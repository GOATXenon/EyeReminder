import { initializeStorage } from "./storageManager.js";

import {
    REMINDER_ALARM_NAME
} from "./constants.js";

import {
    initializeReminderAlarm,
    scheduleNextReminder,
    cancelReminderAlarm
} from "./alarmManager.js";

import {
    initializeStatisticsManager,
    getStatistics,
    recordReminder,
    recordCompleted,
    recordSkipped,
    recordSnoozed
} from "./statisticsManager.js";

import {
    initializeNotificationManager,
    showReminderNotification,
    clearReminderNotification
} from "./notificationManager.js";

import {
    initializeReminderLifecycle,
    openReminderWindow as managerOpenReminderWindow,
    completeReminder as managerCompleteReminder,
    snoozeReminder as managerSnoozeReminder,
    restoreReminderWindow as managerRestoreReminderWindow,
    handleReminderWindowClosed,
    isReminderWindowOpen,
} from "./reminderLifecycle.js";

import {
    initializeFullscreenManager,
    isFullscreenActive,
    delayReminderUntilFullscreenEnds,
    clearPendingReminder,
    resetFullscreenState
} from "./fullscreenManager.js";

import {
    MESSAGE_TYPES,
    REMINDER_RESULT
} from "../shared/messages.js";

import {
    STORAGE_KEYS,
    TIMER
} from "../shared/uiConstants.js";


/*
|--------------------------------------------------------------------------
| Extension Lifecycle
|--------------------------------------------------------------------------
*/

chrome.runtime.onInstalled.addListener(async () => {

    await initializeBackground();

    console.log("Eye Reminder installed.");

});

chrome.runtime.onStartup.addListener(async () => {

    await initializeBackground();

    console.log("Eye Reminder started.");

});

/*
|--------------------------------------------------------------------------
| Alarm Events
|--------------------------------------------------------------------------
*/

chrome.alarms.onAlarm.addListener(async ({ name }) => {

    if (name !== REMINDER_ALARM_NAME) {
        return;
    }

    if (!await remindersAreEnabled()) {
        return;
    }

    const {
        runtime
    } = await chrome.storage.local.get(
        STORAGE_KEYS.RUNTIME
    );

    await chrome.storage.local.set({

        [STORAGE_KEYS.RUNTIME]: {

            ...runtime,

            lastAlarm: Date.now(),
            nextReminderAt: null,
            reminderScheduleKind: null,
            pendingReminderAfterFullscreen: false

        }

    });

    console.log("[Reminder] alarm fired", { name, firedAt: Date.now() });

    if (isFullscreenActive()) {

        delayReminderUntilFullscreenEnds();

        const { runtime: fullscreenRuntime = {} } = await chrome.storage.local.get(
            STORAGE_KEYS.RUNTIME
        );
        await chrome.storage.local.set({
            [STORAGE_KEYS.RUNTIME]: {
                ...fullscreenRuntime,
                pendingReminderAfterFullscreen: true
            }
        });

        return;

    }

    try {
        await openReminderIfEnabled();
    } catch (error) {
        console.error("[Reminder] opening after alarm failed; retrying in one minute", error);
        await scheduleNextReminder(1, "recovery");
    }

});



/*
|--------------------------------------------------------------------------
| Runtime Messages
|--------------------------------------------------------------------------
*/

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

    switch (message.type) {

        case MESSAGE_TYPES.GET_APP_STATE:

            getApplicationState()
                .then(sendResponse)
                .catch((error) => {

                    console.error(
                        "Unable to retrieve application state.",
                        error
                    );

                    sendResponse(null);

                });

            return true;

        case MESSAGE_TYPES.SETTINGS_UPDATED:

            applySettingsUpdate(message.settings)
                .then(() => {

                    sendResponse({

                        success: true

                    });

                })
                .catch((error) => {

                    console.error(
                        "Unable to update settings.",
                        error
                    );

                    sendResponse({

                        success: false

                    });

                });

            return true;

        case MESSAGE_TYPES.SET_REMINDERS_ENABLED:

            setRemindersEnabled(
                message.remindersEnabled
            )
                .then(sendResponse)
                .catch((error) => {

                    console.error(
                        "Unable to update reminder status.",
                        error
                    );

                    sendResponse({

                        success: false

                    });

                });

            return true;

        case MESSAGE_TYPES.OPEN_REMINDER:

            openReminderIfEnabled()
                .then(() => {

                    sendResponse({

                        success: true

                    });

                })
                .catch((error) => {

                    console.error(
                        "Unable to open reminder window.",
                        error
                    );

                    sendResponse({

                        success: false

                    });

                });

            return true;

        case MESSAGE_TYPES.SKIP_NEXT_REMINDER:

            managerCompleteReminder(
                REMINDER_RESULT.SKIPPED
            )
                .then(() => {

                    sendResponse({

                        success: true

                    });

                })
                .catch((error) => {

                    console.error(error);

                    sendResponse({

                        success: false

                    });

                });

            return true;

        case MESSAGE_TYPES.REMINDER_READY:

            sendResponse({

                success: true

            });

            return true;

        case MESSAGE_TYPES.REMINDER_FINISHED:

        case MESSAGE_TYPES.COMPLETE_BREAK:

            managerCompleteReminder(
                REMINDER_RESULT.COMPLETED
            )
                .then(() => {

                    sendResponse({

                        success: true

                    });

                })
                .catch((error) => {

                    console.error(error);

                    sendResponse({

                        success: false

                    });

                });

            return true;

        case MESSAGE_TYPES.SNOOZE_5_MINUTES:

            managerSnoozeReminder(5)
                .then(() => {

                    sendResponse({

                        success: true

                    });

                })
                .catch((error) => {

                    console.error(error);

                    sendResponse({

                        success: false

                    });

                });

            return true;

        case MESSAGE_TYPES.SNOOZE_10_MINUTES:

            managerSnoozeReminder(10)
                .then(() => {

                    sendResponse({

                        success: true

                    });

                })
                .catch((error) => {

                    console.error(error);

                    sendResponse({

                        success: false

                    });

                });

            return true;

        case MESSAGE_TYPES.SKIP_CURRENT_REMINDER:

        case MESSAGE_TYPES.REMINDER_SKIPPED:

            managerCompleteReminder(
                REMINDER_RESULT.SKIPPED
            )
                .then(() => {

                    sendResponse({

                        success: true

                    });

                })
                .catch((error) => {

                    console.error(error);

                    sendResponse({

                        success: false

                    });

                });

            return true;

        case MESSAGE_TYPES.REMINDER_SNOOZED:

            managerSnoozeReminder(
                TIMER.DEFAULT_SNOOZE_5
            )
                .then(() => {

                    sendResponse({

                        success: true

                    });

                })
                .catch((error) => {

                    console.error(error);

                    sendResponse({

                        success: false

                    });

                });

            return true;

        default:

            return false;

    }

});


/*
|--------------------------------------------------------------------------
| Window Events
|--------------------------------------------------------------------------
*/

chrome.windows.onRemoved.addListener(async (windowId) => {
    try {
        await handleReminderWindowClosed(windowId);
    } catch (error) {
        console.error("[Reminder] unable to process reminder window close", error);
    }

});


/*
|--------------------------------------------------------------------------
| Settings
|--------------------------------------------------------------------------
*/

async function applySettingsUpdate(settings) {

    if (!settings) {
        return;
    }

    const validatedSettings = {

        remindersEnabled:
            settings.remindersEnabled !== false,

        reminderInterval: Math.max(
            2,
            Math.min(
                120,
                Number(settings.reminderInterval) || 20
            )
        ),

        breakDuration: Math.max(
            10,
            Math.min(
                60,
                Number(settings.breakDuration) || 20
            )
        ),

        enableSounds: Boolean(
            settings.enableSounds
        ),

        autoCloseReminder:
            settings.autoCloseReminder !== false,

        autoStart: Boolean(
            settings.autoStart
        ),

        pauseFullscreen: Boolean(
            settings.pauseFullscreen
        ),

        theme: [
            "system",
            "light",
            "dark"
        ].includes(settings.theme)
            ? settings.theme
            : "system"

    };

    await chrome.storage.local.set({

        [STORAGE_KEYS.SETTINGS]:
            validatedSettings

    });

    console.log("[Reminder] settings changed", validatedSettings);

    if (validatedSettings.remindersEnabled) {

        await scheduleNextReminder(
            validatedSettings.reminderInterval
        );

    } else {

        await cancelReminderAlarm();

    }

}

async function setRemindersEnabled(
    remindersEnabled
) {

    const {
        settings
    } = await chrome.storage.local.get(
        STORAGE_KEYS.SETTINGS
    );

    const updatedSettings = {

        ...settings,

        remindersEnabled:
            Boolean(remindersEnabled)

    };

    await chrome.storage.local.set({

        [STORAGE_KEYS.SETTINGS]:
            updatedSettings

    });

    if (!updatedSettings.remindersEnabled) {

        await cancelReminderAlarm();

        await clearReminderNotification();

        clearPendingReminder();

        const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
        await chrome.storage.local.set({
            [STORAGE_KEYS.RUNTIME]: {
                ...runtime,
                pendingReminderAfterFullscreen: false
            }
        });

        return {

            success: true

        };

    }

    await scheduleNextReminder(
        updatedSettings.reminderInterval
    );

    return {

        success: true,

        reminderInterval:
            updatedSettings.reminderInterval

    };

}


/*
|--------------------------------------------------------------------------
| Scheduling
|--------------------------------------------------------------------------
*/

async function remindersAreEnabled() {

    const {
        settings
    } = await chrome.storage.local.get(
        STORAGE_KEYS.SETTINGS
    );

    return settings?.remindersEnabled !== false;

}

async function openReminderIfEnabled() {

    if (!await remindersAreEnabled()) {
        return;
    }

    await managerOpenReminderWindow();

}


/*
|--------------------------------------------------------------------------
| Application State
|--------------------------------------------------------------------------
*/

async function getApplicationState() {

    const {
        runtime,
        settings
    } = await chrome.storage.local.get([

        STORAGE_KEYS.RUNTIME,
        STORAGE_KEYS.SETTINGS

    ]);

    const statistics = await getStatistics();

    return {

        runtime,

        settings,

        statistics,

        reminderWindowOpen:
            isReminderWindowOpen()

    };

}

/*
|--------------------------------------------------------------------------
| Initialization
|--------------------------------------------------------------------------
*/

async function initializeBackground() {

    resetFullscreenState();

    await initializeStorage();

    await initializeStatisticsManager();

    initializeNotificationManager({

        openReminder:
            openReminderIfEnabled,

        snoozeReminder:
            managerSnoozeReminder

    });

    initializeReminderLifecycle({

        recordReminder,

        recordCompleted,

        recordSkipped,

        recordSnoozed,

        showReminderNotification

    });

    await initializeFullscreenManager({

        pauseFullscreenEnabled: async () => {

            const {
                settings
            } = await chrome.storage.local.get(
                STORAGE_KEYS.SETTINGS
            );

            return Boolean(
                settings?.pauseFullscreen
            );

        },

        openReminder: async () => {
            await openReminderIfEnabled();
            const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
            await chrome.storage.local.set({
                [STORAGE_KEYS.RUNTIME]: {
                    ...runtime,
                    pendingReminderAfterFullscreen: false
                }
            });
        }

    });

    await getStatistics();

    await managerRestoreReminderWindow();

    await initializeReminderAlarm();

    const { runtime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
    if (runtime.pendingReminderAfterFullscreen && !isFullscreenActive()) {
        console.log("[Reminder] restoring delayed fullscreen reminder");
        await openReminderIfEnabled();
        // Re-read runtime: opening the reminder window updates
        // activeReminderWindowId in storage via setActiveWindow.
        const { runtime: updatedRuntime = {} } = await chrome.storage.local.get(STORAGE_KEYS.RUNTIME);
        await chrome.storage.local.set({
            [STORAGE_KEYS.RUNTIME]: {
                ...updatedRuntime,
                pendingReminderAfterFullscreen: false
            }
        });
    }

}

initializeBackground().catch((error) => {

    console.error(
        "Background initialization failed.",
        error
    );

});
