import { describe, it, expect, beforeEach, vi } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';
import { STORAGE_KEYS } from '../../shared/uiConstants.js';
import { REMINDER_ALARM_NAME } from '../../background/constants.js';

function makeWindow(id, state) {
    return { id, state };
}

describe('Fullscreen Edge Cases - Alarm Gap Bug', () => {
    let openReminderHandler;
    let initializeFullscreenManager;
    let isFullscreenActive;
    let hasPendingReminder;
    let delayReminderUntilFullscreenEnds;
    let clearPendingReminder;
    let resetFullscreenState;
    let pauseFullscreenEnabled;

    beforeEach(async () => {
        vi.resetModules();
        chromeMock.windows.windows.clear();
        chromeMock.windows.nextId = 100;
        openReminderHandler = vi.fn().mockResolvedValue(undefined);
        pauseFullscreenEnabled = vi.fn().mockResolvedValue(true);

        const module = await import('../../background/fullscreenManager.js');
        initializeFullscreenManager = module.initializeFullscreenManager;
        isFullscreenActive = module.isFullscreenActive;
        hasPendingReminder = module.hasPendingReminder;
        delayReminderUntilFullscreenEnds = module.delayReminderUntilFullscreenEnds;
        clearPendingReminder = module.clearPendingReminder;
        resetFullscreenState = module.resetFullscreenState;
    });

    async function dispatchBounds(window) {
        const listener = chromeMock.windows.onBoundsChanged.listeners[0];
        await listener(window);
    }

    describe('BUG: Alarm fires during fullscreen but NO onBoundsChanged fires for tracked window', () => {
        it('should demonstrate the bug: reminder never opens if tracked window exits fullscreen via means not triggering onBoundsChanged with matching ID', async () => {
            // Initial state: window 1 is fullscreen
            chromeMock.windows.windows.set(1, makeWindow(1, 'fullscreen'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled,
                openReminder: openReminderHandler
            });

            expect(isFullscreenActive()).toBe(true);

            // Alarm fires while fullscreen is active
            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);

            // NOW: The fullscreen window (ID 1) closes entirely instead of exiting fullscreen
            // This simulates: user closes the fullscreen window, or window state changes
            // in a way that doesn't trigger onBoundsChanged with window.state !== 'fullscreen'
            // but fullscreenWindowId is still tracked as 1

            // Remove the window from chromeMock - simulating window closed
            chromeMock.windows.windows.delete(1);

            // Fire the onRemoved event for window 1
            const onRemovedListener = chromeMock.windows.onRemoved.listeners[0];
            await onRemovedListener(1);

            // Fix verified: pending reminder fires when tracked fullscreen window is removed
            expect(hasPendingReminder()).toBe(false);
            expect(openReminderHandler).toHaveBeenCalledTimes(1);
            expect(isFullscreenActive()).toBe(false);

            // Attempt to manually trigger onBoundsChanged with a different window
            // This should NOT trigger the reminder again since it already fired
            await dispatchBounds(makeWindow(2, 'normal'));
            expect(openReminderHandler).toHaveBeenCalledTimes(1);
        });

        it('should demonstrate: if tracked window ID changes before alarm fires, old pending reminder is orphaned', async () => {
            // Window 1 enters fullscreen
            chromeMock.windows.windows.set(1, makeWindow(1, 'fullscreen'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled,
                openReminder: openReminderHandler
            });

            // Alarm fires for window 1's fullscreen session
            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);

            // Window 1 exits fullscreen normally - reminder should open
            await dispatchBounds(makeWindow(1, 'normal'));
            expect(openReminderHandler).toHaveBeenCalledTimes(1);
            expect(hasPendingReminder()).toBe(false);

            // Now window 2 enters fullscreen (a NEW fullscreen session)
            await dispatchBounds(makeWindow(2, 'fullscreen'));
            expect(isFullscreenActive()).toBe(true);

            // Another alarm fires while window 2 is fullscreen
            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);

            // Window 2 exits fullscreen
            await dispatchBounds(makeWindow(2, 'normal'));
            expect(openReminderHandler).toHaveBeenCalledTimes(2);
            expect(hasPendingReminder()).toBe(false);

            // This scenario works correctly - each fullscreen session is tracked independently
        });

        it('should demonstrate: rapid fullscreen enter/exit without bounds change listener firing correctly', async () => {
            // This tests the scenario where fullscreen state changes rapidly
            // and the onBoundsChanged listener may not capture all transitions

            chromeMock.windows.windows.set(1, makeWindow(1, 'normal'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled,
                openReminder: openReminderHandler
            });

            // Window enters fullscreen
            await dispatchBounds(makeWindow(1, 'fullscreen'));
            expect(isFullscreenActive()).toBe(true);

            // Alarm fires
            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);

            // Window exits fullscreen - but we dispatch with a DIFFERENT window object
            // (simulating Chrome sending a slightly different window object)
            await dispatchBounds({ id: 1, state: 'normal', focused: true });

            // Should still work because window.id matches
            expect(openReminderHandler).toHaveBeenCalledTimes(1);
            expect(hasPendingReminder()).toBe(false);
        });
    });

    describe('BUG: Service worker restart recovery gap', () => {
        beforeEach(async () => {
            // Clear all storage and windows state between tests for isolation
            chromeMock.storage.local.clear();
            chromeMock.windows.windows.clear();
            chromeMock.windows.nextId = 100;
        });

        it('should recover pending reminder on initializeBackground if fullscreen ended while offline', async () => {
            // Seed storage with pendingReminderAfterFullscreen flag from before restart
            await chromeMock.storage.local.set({
                [STORAGE_KEYS.RUNTIME]: {
                    pendingReminderAfterFullscreen: true,
                    activeReminderWindowId: null,
                    paused: false,
                    nextReminderAt: null,
                    reminderScheduleKind: null,
                    lastAlarm: null
                }
            });

            // Reset module-level volatile state so initializeBackground
            // starts fresh but still reads the persisted flag from storage
            vi.resetModules();

            // Import background.js which calls initializeBackground() unawaited at module level
            await import('../../background/background.js');

            // Wait for initializeBackground to complete (alarm is created during init).
            // Poll with a simple loop rather than using waitFor helper.
            let alarm = await chromeMock.alarms.get(REMINDER_ALARM_NAME);
            let retries = 0;
            while (!alarm && retries < 20) {
                await new Promise(resolve => setTimeout(resolve, 50));
                alarm = await chromeMock.alarms.get(REMINDER_ALARM_NAME);
                retries++;
            }
            if (!alarm) throw new Error('Alarm not created after initializeBackground');

            // Verify that:
            // 1. pendingReminderAfterFullscreen flag is cleared (false) after recovery
            // 2. activeReminderWindowId is set (reminder window created)
            // 3. totalReminders increments (reminder lifecycle recorded)
            const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
            const { statistics } = await chromeMock.storage.local.get(STORAGE_KEYS.STATISTICS);

            expect(runtime.pendingReminderAfterFullscreen).toBe(false);
            expect(runtime.activeReminderWindowId).toBeGreaterThan(0); // Window ID should be created
            expect(statistics.remindersToday).toBeGreaterThan(0); // Reminder recorded
            expect(statistics.totalReminders).toBeGreaterThan(0); // Total count incremented
        });

        it('should NOT recover pending reminder if still in fullscreen after restart', async () => {
            // Seed storage with pendingReminderAfterFullscreen flag AND a tracked fullscreen window
            await chromeMock.storage.local.set({
                [STORAGE_KEYS.RUNTIME]: {
                    pendingReminderAfterFullscreen: true,
                    activeReminderWindowId: null,
                    paused: false,
                    nextReminderAt: null,
                    reminderScheduleKind: null,
                    lastAlarm: null
                }
            });

            // Create a window in fullscreen state so isFullscreenActive() returns true
            chromeMock.windows.windows.set(1, { id: 1, state: 'fullscreen' });

            vi.resetModules();
            await import('../../background/background.js');

            // Wait for initializeBackground to complete.
            let alarm = await chromeMock.alarms.get(REMINDER_ALARM_NAME);
            let retries = 0;
            while (!alarm && retries < 20) {
                await new Promise(resolve => setTimeout(resolve, 50));
                alarm = await chromeMock.alarms.get(REMINDER_ALARM_NAME);
                retries++;
            }
            if (!alarm) throw new Error('Alarm not created after initializeBackground');

            // The flag should still be true because fullscreen is active
            const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
            const { statistics } = await chromeMock.storage.local.get(STORAGE_KEYS.STATISTICS);

            expect(runtime.pendingReminderAfterFullscreen).toBe(true);
            expect(runtime.activeReminderWindowId).toBeNull(); // No window created
            expect(statistics.remindersToday).toBe(0); // No reminder recorded
        });
    });
});