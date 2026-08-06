import {
    NOTIFICATION,
    TIMER
} from "../shared/uiConstants.js";

/*
|--------------------------------------------------------------------------
| Internal Dependencies
|--------------------------------------------------------------------------
*/

let openReminderHandler = null;

let snoozeReminderHandler = null;

let listenersRegistered = false;

/*
|--------------------------------------------------------------------------
| Notification Manager
|--------------------------------------------------------------------------
*/

export function initializeNotificationManager({

    openReminder,

    snoozeReminder

}) {

    openReminderHandler =
        openReminder;

    snoozeReminderHandler =
        snoozeReminder;

    if (listenersRegistered) {
    return;
}

chrome.notifications.onClicked.addListener(

    handleNotificationClick

);

chrome.notifications.onButtonClicked.addListener(

    handleNotificationButtonClick

);

listenersRegistered = true;

}

/*
|--------------------------------------------------------------------------
| Notification Events
|--------------------------------------------------------------------------
*/

async function handleNotificationClick(
    notificationId
) {

    if (
        notificationId !==
        NOTIFICATION.ID
    ) {
        return;
    }

    await clearReminderNotification();

    await openReminderHandler();

}

async function handleNotificationButtonClick(

    notificationId,

    buttonIndex

) {

    if (
        notificationId !==
        NOTIFICATION.ID
    ) {
        return;
    }

    await clearReminderNotification();

    switch (buttonIndex) {

        case NOTIFICATION.BUTTONS.OPEN:

            await openReminderHandler();

            break;

        case NOTIFICATION.BUTTONS.SNOOZE:

            await snoozeReminderHandler(

                TIMER.DEFAULT_SNOOZE_5

            );

            break;

    }

}

/*
|--------------------------------------------------------------------------
| Show Notification
|--------------------------------------------------------------------------
*/

export async function showReminderNotification() {

    try {

        await chrome.notifications.create(

            NOTIFICATION.ID,

            {

                type: "basic",

                iconUrl:
                    NOTIFICATION.ICON,

                title:
                    NOTIFICATION.TITLE,

                message:
                    NOTIFICATION.MESSAGE,

                buttons: [

                    {

                        title:
                            NOTIFICATION.LABELS.OPEN

                    },

                    {

                        title:
                            NOTIFICATION.LABELS.SNOOZE

                    }

                ]

            }

        );

    } catch (error) {

        console.error(

            "Unable to create notification.",

            error

        );

    }

}

/*
|--------------------------------------------------------------------------
| Clear Notification
|--------------------------------------------------------------------------
*/

export async function clearReminderNotification() {

    try {

        await chrome.notifications.clear(

            NOTIFICATION.ID

        );

    } catch (error) {

        console.error(

            "Unable to clear notification.",

            error

        );

    }

}