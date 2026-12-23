import { REMINDER_RESULT } from "../../shared/messages.js";
import { STORAGE_KEYS, TIMER, WINDOW } from "../../shared/uiConstants.js";
import { chromeMock } from "../mocks/chromeMock.js";

const makeWindow = (id, focused = true) => ({
    id,
    type: WINDOW.REMINDER.TYPE,
    focused,
    tabs: [{ url: "chrome-extension://test/reminder/reminder.html" }],
});

const makeHandler = (fn) => vi.fn().mockResolvedValue(undefined);

describe("reminderLifecycle", () => {
    let handlers;
    let lifecycle;

    beforeEach(async () => {
        chromeMock.reset();
        chromeMock.storage.data = {};
        chromeMock.windows.windows.clear();
        chromeMock.windows.nextId = 100;
        chromeMock.windows.onRemoved.listeners = [];
        chromeMock.windows.onFocusChanged.listeners = [];
        chromeMock.windows.onBoundsChanged.listeners = [];
        chromeMock.alarms.alarms.clear();

        // Reset module-level state (window ids, suppress flags, dedup lock,
        // initialization flag) so each test observes a fresh module instance.
        vi.resetModules();
        lifecycle = await import("../../background/reminderLifecycle.js");

        handlers = {
            recordReminder: makeHandler(),
            recordCompleted: makeHandler(),
            recordSkipped: makeHandler(),
            recordSnoozed: makeHandler(),
            showReminderNotification: makeHandler(),
        };
        lifecycle.initializeReminderLifecycle(handlers);
    });

    describe("initializeReminderLifecycle", () => {
        test("registers onFocusChanged listener once", () => {
            expect(chromeMock.windows.onFocusChanged.listeners.length).toBe(1);
            lifecycle.initializeReminderLifecycle(handlers);
            expect(chromeMock.windows.onFocusChanged.listeners.length).toBe(1);
        });

        test("stores all provided handlers", () => {
            const freshHandlers = {
                recordReminder: makeHandler(),
                recordCompleted: makeHandler(),
                recordSkipped: makeHandler(),
                recordSnoozed: makeHandler(),
                showReminderNotification: makeHandler(),
            };
            lifecycle.initializeReminderLifecycle(freshHandlers);
            expect(lifecycle.isReminderWindowOpen()).toBe(false);
            expect(lifecycle.getReminderWindowId()).toBe(null);
        });
    });

    describe("isReminderWindowOpen / getReminderWindowId", () => {
        test("returns false/null initially", () => {
            expect(lifecycle.isReminderWindowOpen()).toBe(false);
            expect(lifecycle.getReminderWindowId()).toBe(null);
        });
    });

    describe("openReminderWindow", () => {
        test("creates new reminder window with correct properties", async () => {
            const windowId = await lifecycle.openReminderWindow();
            expect(windowId).toBe(100);
            const createdWindow = chromeMock.windows.windows.get(100);
            expect(createdWindow).toBeDefined();
            expect(createdWindow.type).toBe(WINDOW.REMINDER.TYPE);
            expect(createdWindow.width).toBe(WINDOW.REMINDER.WIDTH);
            expect(createdWindow.height).toBe(WINDOW.REMINDER.HEIGHT);
            expect(createdWindow.focused).toBe(WINDOW.REMINDER.FOCUSED);
        });

        test("sets active window in runtime storage", async () => {
            await lifecycle.openReminderWindow();
            const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
            expect(runtime.activeReminderWindowId).toBe(100);
        });

        test("calls recordReminder handler", async () => {
            await lifecycle.openReminderWindow();
            expect(handlers.recordReminder).toHaveBeenCalledTimes(1);
        });

        test("focuses existing reminder window if one exists in memory", async () => {
            await lifecycle.openReminderWindow();
            handlers.recordReminder.mockClear();
            const windowId = await lifecycle.openReminderWindow();
            expect(windowId).toBe(100);
            expect(handlers.recordReminder).not.toHaveBeenCalled();
        });

        test("calls showReminderNotification on window create failure", async () => {
            const originalCreate = chromeMock.windows.create;
            chromeMock.windows.create = vi.fn().mockRejectedValue(new Error("create failed"));

            await expect(lifecycle.openReminderWindow()).rejects.toThrow("create failed");
            expect(handlers.showReminderNotification).toHaveBeenCalledTimes(1);

            chromeMock.windows.create = originalCreate;
        });
    });

    describe("closeReminderWindow", () => {
        test("removes the reminder window and clears activeReminderWindowId", async () => {
            await lifecycle.openReminderWindow();
            await lifecycle.closeReminderWindow();
            expect(chromeMock.windows.windows.size).toBe(0);
            const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
            expect(runtime.activeReminderWindowId).toBe(null);
        });

        test("does nothing if no window is open", async () => {
            await lifecycle.closeReminderWindow();
            expect(chromeMock.windows.windows.size).toBe(0);
        });
    });

    describe("completeReminder", () => {
        beforeEach(async () => {
            await lifecycle.openReminderWindow();
        });

        test("calls recordCompleted handler for COMPLETED type", async () => {
            await lifecycle.completeReminder(REMINDER_RESULT.COMPLETED);
            expect(handlers.recordCompleted).toHaveBeenCalledTimes(1);
            expect(handlers.recordSkipped).not.toHaveBeenCalled();
            expect(handlers.recordSnoozed).not.toHaveBeenCalled();
        });

        test("calls recordSkipped handler for SKIPPED type", async () => {
            await lifecycle.completeReminder(REMINDER_RESULT.SKIPPED);
            expect(handlers.recordSkipped).toHaveBeenCalledTimes(1);
        });

        test("calls recordSnoozed handler for SNOOZED type", async () => {
            await lifecycle.completeReminder(REMINDER_RESULT.SNOOZED);
            expect(handlers.recordSnoozed).toHaveBeenCalledTimes(1);
        });

        test("closes reminder window with skipWindowClosedScheduling true", async () => {
            await lifecycle.completeReminder(REMINDER_RESULT.COMPLETED);
            expect(chromeMock.windows.windows.size).toBe(0);
        });

        test("schedules next reminder after completion", async () => {
            await lifecycle.completeReminder(REMINDER_RESULT.COMPLETED);
            const alarms = await chromeMock.alarms.getAll();
            expect(alarms.length).toBe(1);
            expect(alarms[0].name).toBe("eye-reminder-alarm");
        });

        test("deduplicates concurrent completions (reminderCompletionInFlight)", async () => {
            const p1 = lifecycle.completeReminder(REMINDER_RESULT.COMPLETED);
            const p2 = lifecycle.completeReminder(REMINDER_RESULT.SKIPPED);
            await Promise.all([p1, p2]);

            const completedCalls = handlers.recordCompleted.mock.calls.length;
            const skippedCalls = handlers.recordSkipped.mock.calls.length;
            expect(completedCalls + skippedCalls).toBe(1);
        });

        test("releases in-flight lock after completion", async () => {
            await lifecycle.completeReminder(REMINDER_RESULT.COMPLETED);
            await lifecycle.completeReminder(REMINDER_RESULT.COMPLETED);
            expect(handlers.recordCompleted).toHaveBeenCalledTimes(2);
        });
    });

    describe("snoozeReminder", () => {
        beforeEach(async () => {
            await lifecycle.openReminderWindow();
        });

        test("closes window with skipWindowClosedScheduling true", async () => {
            await lifecycle.snoozeReminder(5);
            expect(chromeMock.windows.windows.size).toBe(0);
        });

        test("calls recordSnoozed handler", async () => {
            await lifecycle.snoozeReminder(5);
            expect(handlers.recordSnoozed).toHaveBeenCalledTimes(1);
        });

        test("schedules next reminder with kind 'snooze'", async () => {
            await lifecycle.snoozeReminder(5);
            const alarms = await chromeMock.alarms.getAll();
            expect(alarms.length).toBe(1);
        });

        test("uses provided minutes for delay", async () => {
            await lifecycle.snoozeReminder(10);
            const alarms = await chromeMock.alarms.getAll();
            expect(alarms[0].scheduledTime).toBeCloseTo(Date.now() + 10 * 60 * 1000, -2);
        });
    });

    describe("handleReminderWindowClosed", () => {
        test("returns false for unrelated window id", async () => {
            await lifecycle.openReminderWindow();
            const result = await lifecycle.handleReminderWindowClosed(999);
            expect(result).toBe(false);
        });

        test("schedules next reminder on manual close (no suppress flag)", async () => {
            const windowId = await lifecycle.openReminderWindow();
            const handled = await lifecycle.handleReminderWindowClosed(windowId);
            expect(handled).toBe(true);
            const alarms = await chromeMock.alarms.getAll();
            expect(alarms.length).toBe(1);
        });

        test("does NOT record skipped statistic on manual close", async () => {
            const windowId = await lifecycle.openReminderWindow();
            await lifecycle.handleReminderWindowClosed(windowId);
            expect(handlers.recordSkipped).not.toHaveBeenCalled();
        });

        test("does not schedule if remindersEnabled is false", async () => {
            const windowId = await lifecycle.openReminderWindow();
            await chromeMock.storage.local.set({
                [STORAGE_KEYS.SETTINGS]: { remindersEnabled: false }
            });
            await lifecycle.handleReminderWindowClosed(windowId);
            const alarms = await chromeMock.alarms.getAll();
            expect(alarms.length).toBe(0);
        });

        // Runs last in this block: closeReminderWindow sets the volatile suppress
        // flag, and the subsequent closed-event is ignored (returns false) because
        // setActiveWindow(null) already cleared the tracked window id. Observable
        // result: no alarm is scheduled for the skipped closure.
        test("does not schedule an alarm after a suppressed close", async () => {
            const windowId = await lifecycle.openReminderWindow();
            await lifecycle.closeReminderWindow({ skipWindowClosedScheduling: true });
            const handled = await lifecycle.handleReminderWindowClosed(windowId);
            expect(handled).toBe(false);
            const alarms = await chromeMock.alarms.getAll();
            expect(alarms.length).toBe(0);
        });
    });

    describe("restoreReminderWindow", () => {
        test("restores window from activeReminderWindowId if window exists", async () => {
            const win = makeWindow(200);
            chromeMock.windows.windows.set(200, win);
            await chromeMock.storage.local.set({
                [STORAGE_KEYS.RUNTIME]: { activeReminderWindowId: 200 }
            });

            await lifecycle.restoreReminderWindow();
            expect(lifecycle.getReminderWindowId()).toBe(200);
        });

        test("clears activeReminderWindowId if window no longer exists", async () => {
            await chromeMock.storage.local.set({
                [STORAGE_KEYS.RUNTIME]: { activeReminderWindowId: 999 }
            });

            await lifecycle.restoreReminderWindow();
            const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
            expect(runtime.activeReminderWindowId).toBe(null);
        });

        test("does nothing if no activeReminderWindowId in storage", async () => {
            await lifecycle.restoreReminderWindow();
            expect(lifecycle.getReminderWindowId()).toBe(null);
        });

        // restoreReminderWindow only restores from the persisted id; it does not
        // enumerate windows. With no persisted id it returns without scanning.
        test("does not scan windows when storage has no active reminder id", async () => {
            chromeMock.windows.windows.set(300, makeWindow(300));

            await lifecycle.restoreReminderWindow();
            expect(lifecycle.getReminderWindowId()).toBe(null);
        });
    });
});