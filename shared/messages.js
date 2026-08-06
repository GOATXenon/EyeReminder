/*
|--------------------------------------------------------------------------
| Runtime Message Types
|--------------------------------------------------------------------------
|
| This file contains every runtime message exchanged between the
| background service worker and UI pages.
|
| Never hardcode runtime message names anywhere else.
|
*/

export const MESSAGE_TYPES = {

    /*
    |--------------------------------------------------------------------------
    | Popup
    |--------------------------------------------------------------------------
    */

    GET_APP_STATE:
        "GET_APP_STATE",

    OPEN_REMINDER:
        "OPEN_REMINDER",

    SKIP_NEXT_REMINDER:
        "SKIP_NEXT_REMINDER",

    SET_REMINDERS_ENABLED:
        "SET_REMINDERS_ENABLED",

    /*
    |--------------------------------------------------------------------------
    | Settings
    |--------------------------------------------------------------------------
    */

    SETTINGS_UPDATED:
        "SETTINGS_UPDATED",

    /*
    |--------------------------------------------------------------------------
    | Reminder
    |--------------------------------------------------------------------------
    */

    COMPLETE_BREAK:
        "COMPLETE_BREAK",

    SNOOZE_5_MINUTES:
        "SNOOZE_5_MINUTES",

    SNOOZE_10_MINUTES:
        "SNOOZE_10_MINUTES",

    SKIP_CURRENT_REMINDER:
        "SKIP_CURRENT_REMINDER",

    REMINDER_READY:
        "REMINDER_READY",

    REMINDER_FINISHED:
        "REMINDER_FINISHED",

    REMINDER_SKIPPED:
        "REMINDER_SKIPPED",

    REMINDER_SNOOZED:
        "REMINDER_SNOOZED",

    /*
    |--------------------------------------------------------------------------
    | Fullscreen
    |--------------------------------------------------------------------------
    */

    FULLSCREEN_ENTERED:
        "FULLSCREEN_ENTERED",

    FULLSCREEN_EXITED:
        "FULLSCREEN_EXITED",

    /*
    |--------------------------------------------------------------------------
    | Notifications
    |--------------------------------------------------------------------------
    */

    SHOW_REMINDER_NOTIFICATION:
        "SHOW_REMINDER_NOTIFICATION",

    OPEN_REMINDER_FROM_NOTIFICATION:
        "OPEN_REMINDER_FROM_NOTIFICATION",

    SNOOZE_FROM_NOTIFICATION:
        "SNOOZE_FROM_NOTIFICATION",

    NOTIFICATION_CLICKED:
        "NOTIFICATION_CLICKED",

    NOTIFICATION_BUTTON_CLICKED:
        "NOTIFICATION_BUTTON_CLICKED"

};

Object.freeze(MESSAGE_TYPES);


export const REMINDER_RESULT = Object.freeze({

    COMPLETED: "completed",

    SKIPPED: "skipped",

    SNOOZED: "snoozed"

});
