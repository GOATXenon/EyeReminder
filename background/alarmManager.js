import { REMINDER_ALARM_NAME } from "./constants.js";
import { STORAGE_KEYS, TIMER } from "../shared/uiConstants.js";

function validDelay(value) {
    const delay = Number(value);
    return Number.isFinite(delay) && delay > 0
        ? delay
        : TIMER.DEFAULT_REMINDER_INTERVAL;
}

async function setRuntimeSchedule(scheduledTime, kind = "reminder") {
    const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
    await chrome.storage.local.set({
        [STORAGE_KEYS.RUNTIME]: {
            ...runtime,
            nextReminderAt: scheduledTime,
            reminderScheduleKind: kind
        }
    });
}

/* The named Chrome alarm is the single source of truth. */
export async function initializeReminderAlarm() {
    const { settings } = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
    if (settings?.remindersEnabled === false) {
        await cancelReminderAlarm();
        return null;
    }

    const alarm = await chrome.alarms.get(REMINDER_ALARM_NAME);
    if (alarm?.scheduledTime) {
        await setRuntimeSchedule(alarm.scheduledTime);
        console.log("[Reminder] alarm restored", alarm.scheduledTime);
        return alarm;
    }

    return scheduleNextReminder(settings?.reminderInterval);
}

export async function scheduleNextReminder(reminderInterval, kind = "reminder") {
    const { settings } = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
    if (settings?.remindersEnabled === false) {
        await cancelReminderAlarm();
        return null;
    }

    const delayInMinutes = validDelay(reminderInterval ?? settings?.reminderInterval);
    const scheduledTime = Date.now() + delayInMinutes * 60 * 1000;

    // Creating a named alarm replaces an alarm with the same name. Clear first
    // so the operation is explicit and a stale schedule cannot survive a failure.
    await chrome.alarms.clear(REMINDER_ALARM_NAME);
    await chrome.alarms.create(REMINDER_ALARM_NAME, { when: scheduledTime });

    const alarm = await chrome.alarms.get(REMINDER_ALARM_NAME);
    if (!alarm?.scheduledTime) {
        throw new Error("Reminder alarm was not created.");
    }

    await setRuntimeSchedule(alarm.scheduledTime, kind);
    console.log("[Reminder] alarm scheduled", { kind, scheduledTime: alarm.scheduledTime });
    return alarm;
}

export async function cancelReminderAlarm() {
    const cleared = await chrome.alarms.clear(REMINDER_ALARM_NAME);
    const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
    await chrome.storage.local.set({
        [STORAGE_KEYS.RUNTIME]: {
            ...runtime,
            nextReminderAt: null,
            reminderScheduleKind: null
        }
    });
    console.log("[Reminder] alarm cancelled", { cleared });
    return cleared;
}

export async function recreateReminderAlarm() {
    const { settings } = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
    return scheduleNextReminder(settings?.reminderInterval);
}

export async function reminderAlarmExists() {
    return Boolean(await chrome.alarms.get(REMINDER_ALARM_NAME));
}

export async function ensureSingleReminderAlarm() {
    // Chrome permits only one alarm per name; this repairs runtime metadata too.
    return initializeReminderAlarm();
}
