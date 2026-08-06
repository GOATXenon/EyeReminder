/*
|--------------------------------------------------------------------------
| Window
|--------------------------------------------------------------------------
*/

export const WINDOW = {

    REMINDER: {

        TYPE: "popup",

        WIDTH: 520,

        HEIGHT: 620,

        FOCUSED: true

    }

};

/*
|--------------------------------------------------------------------------
| Timer Defaults
|--------------------------------------------------------------------------
*/

export const TIMER = {

    DEFAULT_REMINDER_INTERVAL: 20,

    DEFAULT_BREAK_DURATION: 20,

    MIN_REMINDER_INTERVAL: 2,

    MAX_REMINDER_INTERVAL: 120,

    MIN_BREAK_DURATION: 10,

    MAX_BREAK_DURATION: 60,

    DEFAULT_SNOOZE_5: 5,

    DEFAULT_SNOOZE_10: 10

};

/*
|--------------------------------------------------------------------------
| Storage Keys
|--------------------------------------------------------------------------
*/

export const STORAGE_KEYS = {

    SETTINGS: "settings",

    RUNTIME: "runtime",

    STATISTICS: "statistics"

};

/*
|--------------------------------------------------------------------------
| Runtime
|--------------------------------------------------------------------------
*/

export const RUNTIME = {

    FULLSCREEN: {

        ACTIVE: false,

        PENDING_REMINDER: false

    }

};

/*
|--------------------------------------------------------------------------
| Statistics
|--------------------------------------------------------------------------
*/

export const STATISTICS = {

    DATE_FORMAT:
        "YYYY-MM-DD",

    DEFAULT: {

        currentDay: "",

        remindersToday: 0,

        completedBreaksToday: 0,

        skippedBreaksToday: 0,

        snoozedBreaksToday: 0,

        totalReminders: 0,

        totalCompletedBreaks: 0,

        totalSkippedBreaks: 0,

        totalSnoozedBreaks: 0

    }

};

/*
|--------------------------------------------------------------------------
| Notifications
|--------------------------------------------------------------------------
*/

export const NOTIFICATION = {

    ID:
        "eye-reminder",

    TITLE:
        "Eye Reminder",

    MESSAGE:
        "It's time to take a short eye break.",

    ICON:
        "assets/icons/128.png",

    BUTTONS: {

        OPEN: 0,

        SNOOZE: 1

    },

    LABELS: {

        OPEN:
            "Open Reminder",

        SNOOZE:
            "Snooze 5 Minutes"

    }

};

/*
|--------------------------------------------------------------------------
| Animation
|--------------------------------------------------------------------------
*/

export const ANIMATION = {

    FAST: 150,

    NORMAL: 250,

    SLOW: 400

};

Object.freeze(WINDOW);
Object.freeze(TIMER);
Object.freeze(STORAGE_KEYS);
Object.freeze(RUNTIME);
Object.freeze(STATISTICS);
Object.freeze(NOTIFICATION);
Object.freeze(ANIMATION);
