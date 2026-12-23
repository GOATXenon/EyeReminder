import { REMINDER_ALARM_NAME } from "../../background/constants.js";
import { REMINDER_RESULT } from "../../shared/messages.js";
import { STORAGE_KEYS, TIMER, WINDOW } from "../../shared/uiConstants.js";
import { chromeMock } from "../mocks/chromeMock.js";

const makeHandler = () => vi.fn().mockResolvedValue(undefined);

// Each invariant test gets a fresh module instance (vi.resetModules) because
// the background managers hold module-level volatile state (window ids,
// suppress flags, dedup lock, listener-registration flags) that mirrors the
// service-worker lifecycle being exercised here.
async function freshLifecycle() {
    vi.resetModules();
    return import("../../background/reminderLifecycle.js");
}

async function freshAlarmManager() {
    return import("../../background/alarmManager.js");
}

async function freshFullscreenManager() {
    return import("../../background/fullscreenManager.js");
}

function resetChromeState() {
    chromeMock.reset();
    chromeMock.storage.data = {};
    chromeMock.windows.windows.clear();
    chromeMock.windows.nextId = 100;
    chromeMock.windows.onRemoved.listeners = [];
    chromeMock.windows.onFocusChanged.listeners = [];
    chromeMock.windows.onBoundsChanged.listeners = [];
    chromeMock.alarms.alarms.clear();
}

function makeLifecycleHandlers() {
    return {
        recordReminder: makeHandler(),
        recordCompleted: makeHandler(),
        recordSkipped: makeHandler(),
        recordSnoozed: makeHandler(),
        showReminderNotification: makeHandler(),
    };
}

describe("Critical invariant: alarm synchronization", () => {
    beforeEach(() => resetChromeState());

    test("eye-reminder-alarm remains the single authoritative alarm across reschedules", async () => {
        const { scheduleNextReminder } = await freshAlarmManager();
        await chromeMock.storage.local.set({
            [STORAGE_KEYS.SETTINGS]: { remindersEnabled: true, reminderInterval: 20 }
        });

        await scheduleNextReminder(10, "reminder");
        await scheduleNextReminder(5, "snooze");

        const alarms = await chromeMock.alarms.getAll();
        expect(alarms).toHaveLength(1);
        expect(alarms[0].name).toBe(REMINDER_ALARM_NAME);

        // runtime metadata stays in sync with the alarm
        const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
        expect(runtime.nextReminderAt).toBe(alarms[0].scheduledTime);
        expect(runtime.reminderScheduleKind).toBe("snooze");
    });

    test("cancelReminderAlarm clears the authoritative alarm and runtime schedule", async () => {
        const { scheduleNextReminder, cancelReminderAlarm } = await freshAlarmManager();
        await chromeMock.storage.local.set({
            [STORAGE_KEYS.SETTINGS]: { remindersEnabled: true }
        });

        await scheduleNextReminder(10);
        await cancelReminderAlarm();

        const alarms = await chromeMock.alarms.getAll();
        expect(alarms).toHaveLength(0);
        const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
        expect(runtime.nextReminderAt).toBe(null);
        expect(runtime.reminderScheduleKind).toBe(null);
    });

    test("scheduleNextReminder returns null and cancels when reminders are disabled", async () => {
        const { scheduleNextReminder, cancelReminderAlarm } = await freshAlarmManager();
        await chromeMock.storage.local.set({
            [STORAGE_KEYS.SETTINGS]: { remindersEnabled: false }
        });

        const result = await scheduleNextReminder(10);
        expect(result).toBe(null);

        const alarms = await chromeMock.alarms.getAll();
        expect(alarms).toHaveLength(0);
    });
});

describe("Critical invariant: reminder window recovery", () => {
    beforeEach(() => resetChromeState());

    test("activeReminderWindowId is persisted on open and reconstructed on restore", async () => {
        const lifecycle = await freshLifecycle();
        const handlers = makeLifecycleHandlers();
        lifecycle.initializeReminderLifecycle(handlers);

        // Fresh service worker: no in-memory window id
        expect(lifecycle.getReminderWindowId()).toBe(null);

        await lifecycle.openReminderWindow();
        const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
        expect(runtime.activeReminderWindowId).toBe(100);

        // Simulate service-worker restart: fresh module, same storage + window
        const restarted = await freshLifecycle();
        restarted.initializeReminderLifecycle(makeLifecycleHandlers());
        await restarted.restoreReminderWindow();

        expect(restarted.getReminderWindowId()).toBe(100);
        expect(restarted.isReminderWindowOpen()).toBe(true);
    });

    test("stale activeReminderWindowId is cleared when the window no longer exists", async () => {
        const lifecycle = await freshLifecycle();
        lifecycle.initializeReminderLifecycle(makeLifecycleHandlers());

        await chromeMock.storage.local.set({
            [STORAGE_KEYS.RUNTIME]: { activeReminderWindowId: 999 }
        });

        await lifecycle.restoreReminderWindow();
        expect(lifecycle.getReminderWindowId()).toBe(null);

        const { runtime } = await chromeMock.storage.local.get(STORAGE_KEYS.RUNTIME);
        expect(runtime.activeReminderWindowId).toBe(null);
    });
});

describe("Critical invariant: fullscreen deferral", () => {
    beforeEach(() => resetChromeState());

    test("reminder deferred during fullscreen fires openReminder on fullscreen exit", async () => {
        const fullscreen = await freshFullscreenManager();
        const openReminder = makeHandler();
        const pauseFullscreenEnabled = vi.fn().mockResolvedValue(true);

        // No fullscreen window at init
        await fullscreen.initializeFullscreenManager({
            pauseFullscreenEnabled,
            openReminder
        });
        expect(fullscreen.isFullscreenActive()).toBe(false);

        // Enter fullscreen: onBoundsChanged fires with a fullscreen window
        const fullscreenWindow = await chromeMock.windows.create({ state: "fullscreen" });
        await chromeMock.windows.onBoundsChanged.dispatch(fullscreenWindow);
        expect(fullscreen.isFullscreenActive()).toBe(true);

        // Alarm fires while fullscreen: reminder is deferred
        fullscreen.delayReminderUntilFullscreenEnds();
        expect(fullscreen.hasPendingReminder()).toBe(true);
        expect(openReminder).not.toHaveBeenCalled();

        // Exit fullscreen: deferred reminder opens
        fullscreenWindow.state = "normal";
        await chromeMock.windows.onBoundsChanged.dispatch(fullscreenWindow);
        expect(fullscreen.isFullscreenActive()).toBe(false);
        expect(fullscreen.hasPendingReminder()).toBe(false);
        expect(openReminder).toHaveBeenCalledTimes(1);
    });

    test("clearPendingReminder drops the deferred reminder without opening it", async () => {
        const fullscreen = await freshFullscreenManager();
        const openReminder = makeHandler();
        await fullscreen.initializeFullscreenManager({
            pauseFullscreenEnabled: vi.fn().mockResolvedValue(true),
            openReminder
        });

        fullscreen.delayReminderUntilFullscreenEnds();
        expect(fullscreen.hasPendingReminder()).toBe(true);

        fullscreen.clearPendingReminder();
        expect(fullscreen.hasPendingReminder()).toBe(false);

        const fullscreenWindow = await chromeMock.windows.create({ state: "fullscreen" });
        await chromeMock.windows.onBoundsChanged.dispatch(fullscreenWindow);
        fullscreenWindow.state = "normal";
        await chromeMock.windows.onBoundsChanged.dispatch(fullscreenWindow);
        expect(openReminder).not.toHaveBeenCalled();
    });
});

describe("Critical invariant: completion deduplication", () => {
    beforeEach(() => resetChromeState());

    test("concurrent completions are deduplicated via the in-flight lock", async () => {
        const lifecycle = await freshLifecycle();
        const handlers = makeLifecycleHandlers();
        lifecycle.initializeReminderLifecycle(handlers);
        await lifecycle.openReminderWindow();

        // The handlers record statistics synchronously-resolved, so to observe
        // the dedup window we block the first handler with a manual promise.
        let release;
        const gate = new Promise((resolve) => { release = resolve; });
        handlers.recordCompleted.mockImplementation(() => gate);

        const p1 = lifecycle.completeReminder(REMINDER_RESULT.COMPLETED);
        const p2 = lifecycle.completeReminder(REMINDER_RESULT.SKIPPED);

        await vi.waitFor(() => {
            expect(handlers.recordCompleted).toHaveBeenCalledTimes(1);
        });
        release();
        await Promise.all([p1, p2]);

        // Exactly one statistic recorded despite two concurrent completions
        const completedCalls = handlers.recordCompleted.mock.calls.length;
        const skippedCalls = handlers.recordSkipped.mock.calls.length;
        expect(completedCalls + skippedCalls).toBe(1);

        // Lock is released: a subsequent completion records again
        await lifecycle.completeReminder(REMINDER_RESULT.COMPLETED);
        expect(handlers.recordCompleted).toHaveBeenCalledTimes(2);
    });
});

describe("Critical invariant: manual-close statistics", () => {
    beforeEach(() => resetChromeState());

    test("no statistic is recorded when the user manually closes the reminder window", async () => {
        const lifecycle = await freshLifecycle();
        const handlers = makeLifecycleHandlers();
        lifecycle.initializeReminderLifecycle(handlers);

        const windowId = await lifecycle.openReminderWindow();
        expect(handlers.recordReminder).toHaveBeenCalledTimes(1);

        // User closes the window directly (onRemoved event path)
        await lifecycle.handleReminderWindowClosed(windowId);

        expect(handlers.recordCompleted).not.toHaveBeenCalled();
        expect(handlers.recordSkipped).not.toHaveBeenCalled();
        expect(handlers.recordSnoozed).not.toHaveBeenCalled();

        // Manual close still schedules the next reminder alarm
        const alarms = await chromeMock.alarms.getAll();
        expect(alarms).toHaveLength(1);
        expect(alarms[0].name).toBe(REMINDER_ALARM_NAME);
    });
});
