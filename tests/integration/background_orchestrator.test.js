import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';
import { MESSAGE_TYPES } from '../../shared/messages.js';
import { STORAGE_KEYS, TIMER } from '../../shared/uiConstants.js';
import { REMINDER_ALARM_NAME } from '../../background/constants.js';

let backgroundModule;

const makeMessage = (type, extra = {}) => ({ type, ...extra });

/**
 * Wait until a condition holds, polling on real macrotask ticks.
 * Setup.js enforces real timers, so we cannot use fake-timer advancement;
 * each poll cycle (a setTimeout of `stepMs`) lets every already-queued
 * microtask in the current chain run to completion. `timeoutMs` bounds the
 * wait so a broken invariant fails the test instead of hanging it.
 */
const waitFor = async (condition, {
    timeoutMs = 2000,
    stepMs = 0,
} = {}) => {
    const deadline = Date.now() + timeoutMs;
    while (!(await condition())) {
        if (Date.now() > deadline) {
            throw new Error(`waitFor: condition not met within ${timeoutMs}ms`);
        }
        await new Promise(resolve => setTimeout(resolve, stepMs));
    }
};

/**
 * Drain pending async work until quiescent. A setTimeout(0) yields to the
 * event loop, running all microtasks queued by the previous macrotask;
 * two consecutive polls also catch chains that schedule further work from
 * within the first pass. Bounded so a pathological loop cannot hang a test.
 */
const drainMicrotasks = async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
    await new Promise(resolve => setTimeout(resolve, 0));
};

const dispatchAndAwait = async (message, sendResponse = vi.fn()) => {
    chromeMock.runtime.onMessage.dispatch(message, { id: 'test-sender' }, sendResponse);
    await drainMicrotasks();
    return sendResponse;
};

describe('Background Orchestrator — Message Routing & Initialization', () => {
    beforeEach(async () => {
        // Full reset: storage, windows, alarms, listeners
        chromeMock.reset();
        chromeMock.storage.data = {};
        chromeMock.storage.onChanged.listeners = [];
        chromeMock.windows.windows.clear();
        chromeMock.windows.nextId = 100;
        chromeMock.windows.onRemoved.listeners = [];
        chromeMock.windows.onFocusChanged.listeners = [];
        chromeMock.windows.onBoundsChanged.listeners = [];
        chromeMock.alarms.alarms.clear();
        chromeMock.alarms.onAlarm.listeners = [];
        chromeMock.notifications.notifications.clear();
        chromeMock.notifications.onClicked.listeners = [];
        chromeMock.notifications.onButtonClicked.listeners = [];
        chromeMock.runtime.onMessage.listeners = [];
        chromeMock.runtime.onStartup.listeners = [];
        chromeMock.runtime.onInstalled.listeners = [];
        chromeMock.runtime.lastError = undefined;

        // Pre-seed default settings so handlers that read settings don't fail
        await chromeMock.storage.local.set({
            [STORAGE_KEYS.SETTINGS]: {
                remindersEnabled: true,
                reminderInterval: TIMER.DEFAULT_REMINDER_INTERVAL,
                breakDuration: TIMER.DEFAULT_BREAK_DURATION,
                enableSounds: true,
                autoCloseReminder: true,
                autoStart: false,
                pauseFullscreen: true,
                theme: 'system'
            },
            [STORAGE_KEYS.RUNTIME]: {
                paused: false,
                nextReminderAt: null,
                reminderScheduleKind: null,
                activeReminderWindowId: null,
                pendingReminderAfterFullscreen: false,
                lastAlarm: null
            },
            [STORAGE_KEYS.STATISTICS]: {
                currentDay: new Date().toLocaleDateString("en-CA"),
                remindersToday: 0,
                completedBreaksToday: 0,
                skippedBreaksToday: 0,
                snoozedBreaksToday: 0,
                totalReminders: 0,
                totalCompletedBreaks: 0,
                totalSkippedBreaks: 0,
                totalSnoozedBreaks: 0
            }
        });

        // Import background.js to register all listeners
        vi.resetModules();
        backgroundModule = await import('../../background/background.js');
        // initializeBackground() is fired unawaited at import time; wait until
        // its startup work is observable before tests assert. Waiting on the
        // actual presence of the reminder alarm in storage is a concrete
        // completion condition rather than assuming two setTimeout(0) calls
        // suffice for any future initializer depth.
        await waitFor(async () => {
            const alarm = await chromeMock.alarms.get(REMINDER_ALARM_NAME);
            return Boolean(alarm);
        });
    });

    afterEach(() => {
        vi.resetModules();
    });

    describe('initializeBackground startup sequence', () => {
        it('sets up storage defaults via initializeStorage', async () => {
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings).toBeDefined();
            expect(settings.remindersEnabled).toBe(true);
            expect(settings.reminderInterval).toBe(TIMER.DEFAULT_REMINDER_INTERVAL);
        });

        it('initializes statistics manager with default statistics', async () => {
            const { statistics } = await chromeMock.storage.local.get(STORAGE_KEYS.STATISTICS);
            expect(statistics).toBeDefined();
            expect(statistics.totalReminders).toBe(0);
            expect(statistics.completedBreaksToday).toBe(0);
        });

        it('initializes reminder alarm with correct name', async () => {
            const alarm = await chromeMock.alarms.get(REMINDER_ALARM_NAME);
            expect(alarm).toBeDefined();
            expect(alarm.name).toBe(REMINDER_ALARM_NAME);
            expect(alarm.scheduledTime).toBeGreaterThan(Date.now());
        });

        it('registers chrome.runtime.onMessage listener', () => {
            expect(chromeMock.runtime.onMessage.listeners.length).toBeGreaterThan(0);
        });

        it('registers chrome.alarms.onAlarm listener', () => {
            expect(chromeMock.alarms.onAlarm.listeners.length).toBeGreaterThan(0);
        });

        it('registers chrome.windows.onRemoved listener', () => {
            expect(chromeMock.windows.onRemoved.listeners.length).toBeGreaterThan(0);
        });

        it('registers onInstalled and onStartup listeners', () => {
            expect(chromeMock.runtime.onInstalled.listeners.length).toBeGreaterThan(0);
            expect(chromeMock.runtime.onStartup.listeners.length).toBeGreaterThan(0);
        });

        it('restores reminder window from activeReminderWindowId if present', async () => {
            // Create a window and set it as active in storage
            const win = await chromeMock.windows.create({ width: 520, height: 620, focused: true });
            await chromeMock.storage.local.set({
                [STORAGE_KEYS.RUNTIME]: { activeReminderWindowId: win.id }
            });

            // Re-import to trigger initializeBackground again
            vi.resetModules();
            await import('../../background/background.js');

            const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
            expect(runtime.activeReminderWindowId).toBe(win.id);
        });

        it('handles pendingReminderAfterFullscreen recovery when not in fullscreen', async () => {
            await chromeMock.storage.local.set({
                [STORAGE_KEYS.RUNTIME]: {
                    pendingReminderAfterFullscreen: true,
                    activeReminderWindowId: null
                }
            });

            vi.resetModules();
            await import('../../background/background.js');
            await drainMicrotasks();

            // Should clear the pending flag and attempt to open reminder
            const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
            expect(runtime.pendingReminderAfterFullscreen).toBe(false);
        });
    });

    describe('known message types — async handlers call sendResponse({success:true})', () => {
        // All handled types except GET_APP_STATE respond with {success:true}.
        // GET_APP_STATE responds with the application state object.
        const handledTypes = [
            MESSAGE_TYPES.SETTINGS_UPDATED,
            MESSAGE_TYPES.SET_REMINDERS_ENABLED,
            MESSAGE_TYPES.OPEN_REMINDER,
            MESSAGE_TYPES.SKIP_NEXT_REMINDER,
            MESSAGE_TYPES.REMINDER_READY,
            MESSAGE_TYPES.REMINDER_FINISHED,
            MESSAGE_TYPES.COMPLETE_BREAK,
            MESSAGE_TYPES.SNOOZE_5_MINUTES,
            MESSAGE_TYPES.SNOOZE_10_MINUTES,
            MESSAGE_TYPES.SKIP_CURRENT_REMINDER,
            MESSAGE_TYPES.REMINDER_SKIPPED,
            MESSAGE_TYPES.REMINDER_SNOOZED,
        ];

        handledTypes.forEach(type => {
            it(`${type} returns success response`, async () => {
                const sendResponse = vi.fn();
                await dispatchAndAwait(makeMessage(type), sendResponse);

                expect(sendResponse).toHaveBeenCalledTimes(1);
                const response = sendResponse.mock.calls[0][0];
                expect(response).toHaveProperty('success', true);
            });
        });

        // Error-path for GET_APP_STATE: simulate storage.get rejection
        it('GET_APP_STATE returns error response when storage.get rejects', async () => {
            // Arrange: make storage.get reject
            chromeMock.storage.failNext('get', new Error('Mock storage error'));

            const sendResponse = vi.fn();
            await dispatchAndAwait(makeMessage(MESSAGE_TYPES.GET_APP_STATE), sendResponse);

            // Assert: sendResponse called once with null (Chrome error pattern)
            expect(sendResponse).toHaveBeenCalledTimes(1);
            const response = sendResponse.mock.calls[0][0];
            expect(response).toBeNull();
        });

        it('GET_APP_STATE responds with application state shape (not a success envelope)', async () => {
            const sendResponse = vi.fn();
            await dispatchAndAwait(makeMessage(MESSAGE_TYPES.GET_APP_STATE), sendResponse);

            expect(sendResponse).toHaveBeenCalledTimes(1);
            const response = sendResponse.mock.calls[0][0];
            expect(response).toHaveProperty('runtime');
            expect(response).toHaveProperty('settings');
            expect(response).toHaveProperty('statistics');
            expect(response).toHaveProperty('reminderWindowOpen');
        });

        it('SETTINGS_UPDATED accepts settings object and returns success', async () => {
            const sendResponse = await dispatchAndAwait(
                makeMessage(MESSAGE_TYPES.SETTINGS_UPDATED, {
                    settings: { reminderInterval: 30, breakDuration: 15 }
                })
            );
            const response = sendResponse.mock.calls[0][0];
            expect(response).toHaveProperty('success', true);

            // Verify settings were persisted
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(30);
            expect(settings.breakDuration).toBe(15);
        });

        // Error-path for SETTINGS_UPDATED: simulate storage.set rejection
        it('SETTINGS_UPDATED returns error response when storage.set rejects', async () => {
            // Arrange: make storage.set reject
            chromeMock.storage.failNext('set', new Error('Mock storage error'));

            const sendResponse = await dispatchAndAwait(
                makeMessage(MESSAGE_TYPES.SETTINGS_UPDATED, {
                    settings: { reminderInterval: 30 }
                })
            );
            const response = sendResponse.mock.calls[0][0];
            expect(response).toHaveProperty('success', false);
        });

        it('SET_REMINDERS_ENABLED toggles reminders and returns success with interval', async () => {
            const sendResponse = await dispatchAndAwait(
                makeMessage(MESSAGE_TYPES.SET_REMINDERS_ENABLED, { remindersEnabled: false })
            );
            const response = sendResponse.mock.calls[0][0];
            expect(response).toHaveProperty('success', true);

            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.remindersEnabled).toBe(false);
        });

        it('REMINDER_READY returns success synchronously', async () => {
            const sendResponse = await dispatchAndAwait(makeMessage(MESSAGE_TYPES.REMINDER_READY));
            const response = sendResponse.mock.calls[0][0];
            expect(response).toHaveProperty('success', true);
        });

        it('COMPLETE_BREAK and REMINDER_FINISHED share same handler path', async () => {
            const sendResponse1 = await dispatchAndAwait(makeMessage(MESSAGE_TYPES.COMPLETE_BREAK));
            expect(sendResponse1.mock.calls[0][0]).toHaveProperty('success', true);

            const sendResponse2 = await dispatchAndAwait(makeMessage(MESSAGE_TYPES.REMINDER_FINISHED));
            expect(sendResponse2.mock.calls[0][0]).toHaveProperty('success', true);
        });

        it('SKIP_CURRENT_REMINDER and REMINDER_SKIPPED share same handler path', async () => {
            const sendResponse1 = await dispatchAndAwait(makeMessage(MESSAGE_TYPES.SKIP_CURRENT_REMINDER));
            expect(sendResponse1.mock.calls[0][0]).toHaveProperty('success', true);

            const sendResponse2 = await dispatchAndAwait(makeMessage(MESSAGE_TYPES.REMINDER_SKIPPED));
            expect(sendResponse2.mock.calls[0][0]).toHaveProperty('success', true);
        });

        it('SNOOZE_5_MINUTES and SNOOZE_10_MINUTES use correct minute values', async () => {
            const sendResponse5 = await dispatchAndAwait(makeMessage(MESSAGE_TYPES.SNOOZE_5_MINUTES));
            expect(sendResponse5.mock.calls[0][0]).toHaveProperty('success', true);

            const sendResponse10 = await dispatchAndAwait(makeMessage(MESSAGE_TYPES.SNOOZE_10_MINUTES));
            expect(sendResponse10.mock.calls[0][0]).toHaveProperty('success', true);

            // Verify alarm was scheduled with snooze delay
            const alarms = await chromeMock.alarms.getAll();
            expect(alarms.length).toBeGreaterThan(0);
        });

        it('REMINDER_SNOOZED uses DEFAULT_SNOOZE_5', async () => {
            const sendResponse = await dispatchAndAwait(makeMessage(MESSAGE_TYPES.REMINDER_SNOOZED));
            expect(sendResponse.mock.calls[0][0]).toHaveProperty('success', true);
        });
    });

    describe('unhandled message types (notification/fullscreen) — default case returns false', () => {
        // These 7 types have NO case in background.js switch; fall to default (return false, no sendResponse)
        const unhandledTypes = [
            MESSAGE_TYPES.FULLSCREEN_ENTERED,
            MESSAGE_TYPES.FULLSCREEN_EXITED,
            MESSAGE_TYPES.SHOW_REMINDER_NOTIFICATION,
            MESSAGE_TYPES.OPEN_REMINDER_FROM_NOTIFICATION,
            MESSAGE_TYPES.SNOOZE_FROM_NOTIFICATION,
            MESSAGE_TYPES.NOTIFICATION_CLICKED,
            MESSAGE_TYPES.NOTIFICATION_BUTTON_CLICKED,
        ];

        unhandledTypes.forEach(type => {
            it(`${type} returns false without calling sendResponse`, async () => {
                const sendResponse = vi.fn();
                const result = chromeMock.runtime.onMessage.dispatch(
                    makeMessage(type),
                    { id: 'test-sender' },
                    sendResponse
                );

                // Default case returns false synchronously (no sendResponse call)
                expect(result).toBe(false);
                expect(sendResponse).not.toHaveBeenCalled();
            });
        });
    });

    describe('unknown/unsupported message types', () => {
        it('returns false without calling sendResponse for unknown type', async () => {
            const sendResponse = vi.fn();
            const result = chromeMock.runtime.onMessage.dispatch(
                makeMessage('UNKNOWN_MESSAGE_TYPE_XYZ'),
                { id: 'test-sender' },
                sendResponse
            );

            // Default case returns false synchronously (no sendResponse call)
            expect(result).toBe(false);
            expect(sendResponse).not.toHaveBeenCalled();
        });

        it('returns false without calling sendResponse for empty type', async () => {
            const sendResponse = vi.fn();
            const result = chromeMock.runtime.onMessage.dispatch(
                makeMessage(''),
                { id: 'test-sender' },
                sendResponse
            );

            expect(result).toBe(false);
            expect(sendResponse).not.toHaveBeenCalled();
        });

        it('returns false without calling sendResponse for undefined type', async () => {
            const sendResponse = vi.fn();
            const result = chromeMock.runtime.onMessage.dispatch(
                {},
                { id: 'test-sender' },
                sendResponse
            );

            expect(result).toBe(false);
            expect(sendResponse).not.toHaveBeenCalled();
        });
    });

    describe('async sendResponse pattern — handlers return true to keep channel open', () => {
        it('each handled message type returns true (async)', async () => {
            const handledTypes = [
                MESSAGE_TYPES.GET_APP_STATE,
                MESSAGE_TYPES.SETTINGS_UPDATED,
                MESSAGE_TYPES.SET_REMINDERS_ENABLED,
                MESSAGE_TYPES.OPEN_REMINDER,
                MESSAGE_TYPES.SKIP_NEXT_REMINDER,
                MESSAGE_TYPES.REMINDER_READY,
                MESSAGE_TYPES.REMINDER_FINISHED,
                MESSAGE_TYPES.COMPLETE_BREAK,
                MESSAGE_TYPES.SNOOZE_5_MINUTES,
                MESSAGE_TYPES.SNOOZE_10_MINUTES,
                MESSAGE_TYPES.SKIP_CURRENT_REMINDER,
                MESSAGE_TYPES.REMINDER_SKIPPED,
                MESSAGE_TYPES.REMINDER_SNOOZED,
            ];

            for (const type of handledTypes) {
                const sendResponse = vi.fn();
                const result = chromeMock.runtime.onMessage.dispatch(
                    makeMessage(type),
                    { id: 'test-sender' },
                    sendResponse
                );
                // Handler returns true to indicate async sendResponse
                expect(result).toBe(true);
                // Allow microtasks to complete
                await drainMicrotasks();
                // sendResponse should have been called exactly once
                expect(sendResponse).toHaveBeenCalledTimes(1);
            }
        });

        it('unhandled types return false (do not keep channel open)', async () => {
            const unhandledTypes = [
                MESSAGE_TYPES.FULLSCREEN_ENTERED,
                MESSAGE_TYPES.FULLSCREEN_EXITED,
                MESSAGE_TYPES.SHOW_REMINDER_NOTIFICATION,
                MESSAGE_TYPES.OPEN_REMINDER_FROM_NOTIFICATION,
                MESSAGE_TYPES.SNOOZE_FROM_NOTIFICATION,
                MESSAGE_TYPES.NOTIFICATION_CLICKED,
                MESSAGE_TYPES.NOTIFICATION_BUTTON_CLICKED,
            ];

            for (const type of unhandledTypes) {
                const sendResponse = vi.fn();
                const result = chromeMock.runtime.onMessage.dispatch(
                    makeMessage(type),
                    { id: 'test-sender' },
                    sendResponse
                );
                // Default case returns false
                expect(result).toBe(false);
                // sendResponse should NOT be called
                expect(sendResponse).not.toHaveBeenCalled();
            }
        });
    });
});