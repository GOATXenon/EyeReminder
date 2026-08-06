import {
    MESSAGE_TYPES
} from "../shared/messages.js";

/*
|--------------------------------------------------------------------------
| Runtime Manager
|--------------------------------------------------------------------------
*/

export function initializeRuntimeManager({

    getApplicationState,

    applySettingsUpdate,

    openReminderWindow,

    completeReminder,

    snoozeReminder,

    recordCompleted,

    recordSkipped,

    recordSnoozed

}) {

    chrome.runtime.onMessage.addListener(

        (message, sender, sendResponse) => {

            handleRuntimeMessage(

                message,

                sendResponse,

                {

                    getApplicationState,

                    applySettingsUpdate,

                    openReminderWindow,

                    completeReminder,

                    snoozeReminder,

                    recordCompleted,

                    recordSkipped,

                    recordSnoozed

                }

            );

            return true;

        }

    );

}

/*
|--------------------------------------------------------------------------
| Message Router
|--------------------------------------------------------------------------
*/

async function handleRuntimeMessage(

    message,

    sendResponse,

    handlers

) {

    try {

        switch (message.type) {

            case MESSAGE_TYPES.GET_APP_STATE:

                sendResponse(

                    await handlers.getApplicationState()

                );

                return;

            case MESSAGE_TYPES.SETTINGS_UPDATED:

                await handlers.applySettingsUpdate(

                    message.settings

                );

                sendResponse({

                    success: true

                });

                return;

            case MESSAGE_TYPES.OPEN_REMINDER:

                await handlers.openReminderWindow();

                sendResponse({

                    success: true

                });

                return;

            case MESSAGE_TYPES.COMPLETE_BREAK:

            case MESSAGE_TYPES.REMINDER_FINISHED:

                await handlers.completeReminder({

                    statisticRecorder:

                        handlers.recordCompleted

                });

                sendResponse({

                    success: true

                });

                return;

            case MESSAGE_TYPES.SKIP_NEXT_REMINDER:

            case MESSAGE_TYPES.SKIP_CURRENT_REMINDER:

            case MESSAGE_TYPES.REMINDER_SKIPPED:

                await handlers.completeReminder({

                    statisticRecorder:

                        handlers.recordSkipped

                });

                sendResponse({

                    success: true

                });

                return;

            case MESSAGE_TYPES.SNOOZE_5_MINUTES:

                await handlers.snoozeReminder({

                    minutes: 5,

                    recordSnoozed:

                        handlers.recordSnoozed

                });

                sendResponse({

                    success: true

                });

                return;

            case MESSAGE_TYPES.SNOOZE_10_MINUTES:

                await handlers.snoozeReminder({

                    minutes: 10,

                    recordSnoozed:

                        handlers.recordSnoozed

                });

                sendResponse({

                    success: true

                });

                return;

            case MESSAGE_TYPES.REMINDER_READY:

                sendResponse({

                    success: true

                });

                return;

            default:

                sendResponse({

                    success: false,

                    error:

                        "Unknown runtime message."

                });

        }

    } catch (error) {

        console.error(

            "Runtime manager error.",

            error

        );

        sendResponse({

            success: false,

            error:

                error.message

        });

    }

}