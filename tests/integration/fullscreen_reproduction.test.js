import { describe, it, expect, beforeEach, vi } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';

function makeWindow(id, state) {
    return { id, state };
}

describe('Fullscreen Manager - Race Condition Bug', () => {
    let openReminderHandler;
    let initializeFullscreenManager;
    let isFullscreenActive;
    let hasPendingReminder;
    let delayReminderUntilFullscreenEnds;

    beforeEach(async () => {
        vi.resetModules();
        chromeMock.windows.windows.clear();
        chromeMock.windows.nextId = 100;
        openReminderHandler = vi.fn().mockResolvedValue(undefined);

        const module = await import('../../background/fullscreenManager.js');
        initializeFullscreenManager = module.initializeFullscreenManager;
        isFullscreenActive = module.isFullscreenActive;
        hasPendingReminder = module.hasPendingReminder;
        delayReminderUntilFullscreenEnds = module.delayReminderUntilFullscreenEnds;
    });

    async function dispatchBounds(window) {
        const listener = chromeMock.windows.onBoundsChanged.listeners[0];
        await listener(window);
    }

    describe('Scenario: alarm fires while fullscreen pending, then window exits fullscreen', () => {
        it('should open pending reminder when exiting fullscreen after alarm fires', async () => {
            // Set up initial state with a fullscreen window
            chromeMock.windows.windows.set(1, makeWindow(1, 'fullscreen'));
            chromeMock.windows.windows.set(2, makeWindow(2, 'normal'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled: async () => true,
                openReminder: openReminderHandler
            });

            // Simulate alarm firing (sets pendingReminderAfterFullscreen = true)
            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);

            // Window 1 exits fullscreen (this should trigger the reminder)
            await dispatchBounds(makeWindow(1, 'normal'));

            expect(isFullscreenActive()).toBe(false);
            expect(hasPendingReminder()).toBe(false);
            expect(openReminderHandler).toHaveBeenCalledTimes(1);
        });

        it('should NOT open reminder when a different window exits fullscreen', async () => {
            // Set up initial state with a fullscreen window
            chromeMock.windows.windows.set(1, makeWindow(1, 'fullscreen'));
            chromeMock.windows.windows.set(2, makeWindow(2, 'normal'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled: async () => true,
                openReminder: openReminderHandler
            });

            // Simulate alarm firing (sets pendingReminderAfterFullscreen = true)
            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);

            // Window 2 (not the tracked fullscreen window) exits fullscreen
            await dispatchBounds(makeWindow(2, 'normal'));

            expect(hasPendingReminder()).toBe(true);
            expect(openReminderHandler).not.toHaveBeenCalled();
        });
    });

    describe('Scenario: reminder opened but fullscreen tracking stuck', () => {
        it('should clear fullscreen state on window exit', async () => {
            chromeMock.windows.windows.set(1, makeWindow(1, 'fullscreen'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled: async () => true,
                openReminder: openReminderHandler
            });

            // Enter fullscreen
            await dispatchBounds(makeWindow(1, 'fullscreen'));
            expect(isFullscreenActive()).toBe(true);

            // Exit fullscreen
            await dispatchBounds(makeWindow(1, 'normal'));
            expect(isFullscreenActive()).toBe(false);
        });

        it('should open pending reminder when alarm fires during fullscreen and window then exits', async () => {
            chromeMock.windows.windows.set(1, makeWindow(1, 'fullscreen'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled: async () => true,
                openReminder: openReminderHandler
            });

            // Window enters fullscreen
            await dispatchBounds(makeWindow(1, 'fullscreen'));
            expect(isFullscreenActive()).toBe(true);

            // Alarm fires while fullscreen active
            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);

            // Window exits fullscreen
            await dispatchBounds(makeWindow(1, 'normal'));

            expect(isFullscreenActive()).toBe(false);
            expect(hasPendingReminder()).toBe(false);
            expect(openReminderHandler).toHaveBeenCalledTimes(1);
        });
    });
});
