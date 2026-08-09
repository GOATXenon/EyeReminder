import { WINDOW, TIMER, STORAGE_KEYS } from "../shared/uiConstants.js";
import { scheduleNextReminder } from "./alarmManager.js";
import { REMINDER_RESULT } from "../shared/messages.js";
import { recordCompleted, recordSkipped, recordSnoozed } from "./statisticsManager.js";

let reminderWindowId = null;
let recordReminderHandler = null;
let recordCompletedHandler = null;
let recordSkippedHandler = null;
let recordSnoozedHandler = null;
let showReminderNotificationHandler = null;
let reminderLifecycleInitialized = false;
let reminderWindowFocused = false;
let reminderCompletionPromise = null;
let reminderCompletionInFlight = false;
let suppressWindowClosedScheduling = false;
let closingReminderWindowId = null;

function logReminderLifecycle(event, details = {}) {
    console.log("[Reminder]", event, details);
}

function setReminderWindowFocusState(isFocused) {
    reminderWindowFocused = isFocused;
}

function initializeFocusTracking() {
    if (reminderLifecycleInitialized) return;
    reminderLifecycleInitialized = true;

    chrome.windows.onFocusChanged.addListener(async (windowId) => {
        if (reminderWindowId === null || reminderWindowId === undefined) {
            if (reminderWindowFocused) {
                setReminderWindowFocusState(false);
            }
            return;
        }

        if (windowId === reminderWindowId) {
            if (!reminderWindowFocused) {
                setReminderWindowFocusState(true);
                logReminderLifecycle("focused", { windowId });
            }
            return;
        }

        if (reminderWindowFocused) {
            setReminderWindowFocusState(false);
            logReminderLifecycle("lost focus", { windowId, reminderWindowId });
        }

        try {
            await chrome.windows.update(reminderWindowId, { drawAttention: true });
            logReminderLifecycle("visibility request", { windowId: reminderWindowId });
        } catch (error) {
            console.warn("[Reminder] unable to request visibility", { windowId: reminderWindowId, error });
        }
    });
}

export function initializeReminderLifecycle(handlers) {
    recordReminderHandler = handlers.recordReminder;
    recordCompletedHandler = handlers.recordCompleted;
    recordSkippedHandler = handlers.recordSkipped;
    recordSnoozedHandler = handlers.recordSnoozed;
    showReminderNotificationHandler = handlers.showReminderNotification;
    initializeFocusTracking();
}

async function setActiveWindow(windowId) {
    reminderWindowId = windowId;
    const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
    await chrome.storage.local.set({
        [STORAGE_KEYS.RUNTIME]: { ...runtime, activeReminderWindowId: windowId }
    });
    if (windowId === null || windowId === undefined) {
        setReminderWindowFocusState(false);
        closingReminderWindowId = null;
    }
}

export function isReminderWindowOpen() {
    return reminderWindowId !== null;
}

export function getReminderWindowId() {
    return reminderWindowId;
}

export async function openReminderWindow() {
    const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
    const existingId = reminderWindowId ?? runtime.activeReminderWindowId;

    if (existingId !== null && existingId !== undefined) {
        try {
            await chrome.windows.update(existingId, { focused: true });
            await setActiveWindow(existingId);
            setReminderWindowFocusState(true);
            logReminderLifecycle("focused", { windowId: existingId });
            return existingId;
        } catch {
            await setActiveWindow(null);
        }
    }

    try {
        const reminderWindow = await chrome.windows.create({
            url: "reminder/reminder.html",
            type: WINDOW.REMINDER.TYPE,
            width: WINDOW.REMINDER.WIDTH,
            height: WINDOW.REMINDER.HEIGHT,
            focused: WINDOW.REMINDER.FOCUSED
        });
        await setActiveWindow(reminderWindow.id);
        setReminderWindowFocusState(true);
        await recordReminderHandler?.();
        logReminderLifecycle("opened", { windowId: reminderWindow.id });
        return reminderWindow.id;
    } catch (error) {
        console.error("[Reminder] unable to open window", error);
        await showReminderNotificationHandler?.();
        throw error;
    }
}

async function resolveReminderWindowId() {
    const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
    const windowId = reminderWindowId ?? runtime.activeReminderWindowId;
    if (windowId !== null && windowId !== undefined) {
        return windowId;
    }

    try {
        const windows = await chrome.windows.getAll({ populate: true });
        const reminderWindow = windows.find((window) => {
            return window.type === WINDOW.REMINDER.TYPE &&
                window.tabs?.some((tab) =>
                    typeof tab.url === "string" &&
                    tab.url.endsWith("/reminder/reminder.html")
                );
        });
        return reminderWindow?.id ?? null;
    } catch (error) {
        console.warn("[Reminder] unable to resolve reminder window id", error);
        return null;
    }
}

export async function closeReminderWindow(options = {}) {
    const windowId = await resolveReminderWindowId();
    if (windowId === null || windowId === undefined) return;

    closingReminderWindowId = windowId;
    suppressWindowClosedScheduling = Boolean(options.skipWindowClosedScheduling);
    await setActiveWindow(null);

    try {
        await chrome.windows.remove(windowId);
    } catch {
        // It may have already been closed by the user.
    }

    logReminderLifecycle("closed", { windowId });
}

export async function completeReminder(statisticType) {
    if (reminderCompletionInFlight && reminderCompletionPromise) {
        logReminderLifecycle("completion already in progress", { result: statisticType });
        return reminderCompletionPromise;
    }

    reminderCompletionInFlight = true;
    reminderCompletionPromise = (async () => {
        try {
            try {
                if (statisticType === REMINDER_RESULT.COMPLETED) {
                    const fn = recordCompletedHandler ?? recordCompleted;
                    await fn?.();
                }
                if (statisticType === REMINDER_RESULT.SKIPPED) {
                    const fn = recordSkippedHandler ?? recordSkipped;
                    await fn?.();
                }
                if (statisticType === REMINDER_RESULT.SNOOZED) {
                    const fn = recordSnoozedHandler ?? recordSnoozed;
                    await fn?.();
                }
            } catch (error) {
                console.error("[Reminder] recording statistic failed", { error, statisticType });
            }

            await closeReminderWindow({ skipWindowClosedScheduling: true });
            const { settings } = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
            await scheduleNextReminder(settings?.reminderInterval ?? TIMER.DEFAULT_REMINDER_INTERVAL);
            const event = statisticType === REMINDER_RESULT.SKIPPED
                ? "skipped"
                : "completed";
            logReminderLifecycle(event, { result: statisticType });
        } finally {
            reminderCompletionInFlight = false;
            reminderCompletionPromise = null;
        }
    })();

    return reminderCompletionPromise;
}

export async function snoozeReminder(minutes) {
    await closeReminderWindow({ skipWindowClosedScheduling: true });
    await recordSnoozedHandler?.();
    await scheduleNextReminder(minutes, "snooze");
    logReminderLifecycle("snoozed", { minutes });
}

export async function handleReminderWindowClosed(windowId) {
    const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
    const activeId = reminderWindowId ?? runtime.activeReminderWindowId;

    if (windowId !== activeId && windowId !== closingReminderWindowId) {
        return false;
    }

    if (suppressWindowClosedScheduling) {
        suppressWindowClosedScheduling = false;
        closingReminderWindowId = null;
        return true;
    }

    await setActiveWindow(null);
    const { settings } = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
    if (settings?.remindersEnabled !== false) {
        await scheduleNextReminder(settings?.reminderInterval ?? TIMER.DEFAULT_REMINDER_INTERVAL);
        logReminderLifecycle("window closed; next alarm scheduled", { windowId });
    }
    closingReminderWindowId = null;
    return true;
}

export async function restoreReminderWindow() {
    const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
    if (runtime.activeReminderWindowId === null || runtime.activeReminderWindowId === undefined) return;
    try {
        await chrome.windows.get(runtime.activeReminderWindowId);
        reminderWindowId = runtime.activeReminderWindowId;
        setReminderWindowFocusState(true);
    } catch {
        await setActiveWindow(null);
    }
}
