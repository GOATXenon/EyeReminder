export const STORAGE_VERSION = 1;

export const REMINDER_ALARM_NAME = "eye-reminder-alarm";

export const DEFAULT_STORAGE = {
    version: STORAGE_VERSION,

    settings: {
        remindersEnabled: true,
        reminderInterval: 20,
        breakDuration: 20,
        enableSounds: true,
        autoCloseReminder: true,
        autoStart: false,
        pauseFullscreen: true,
        theme: "system"
    },

    statistics: {
        totalReminders: 0,
        completedBreaks: 0,
        skippedBreaks: 0,
        snoozedBreaks: 0,
        totalBreakSeconds: 0,
        lastReminder: null,
        history: {}
    },

    runtime: {
        paused: false,
        nextReminderAt: null,
        reminderScheduleKind: null,
        pendingReminderAfterFullscreen: false,
        activeReminderWindowId: null,
        lastAlarm: null
    }
};
