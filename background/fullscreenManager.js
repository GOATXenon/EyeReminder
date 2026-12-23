/*
|--------------------------------------------------------------------------
| Runtime State
|--------------------------------------------------------------------------
*/

let fullscreenWindowId = null;

let pendingReminderAfterFullscreen = false;

let pauseFullscreenEnabledHandler = null;

let openReminderHandler = null;

let listenersRegistered = false;

/*
|--------------------------------------------------------------------------
| Initialization
|--------------------------------------------------------------------------
*/

export async function initializeFullscreenManager({

    pauseFullscreenEnabled,

    openReminder

}) {

	pauseFullscreenEnabledHandler =
    pauseFullscreenEnabled;

    openReminderHandler = openReminder;

    const windows = await chrome.windows.getAll();
    const fullscreenWindow = windows.find((window) => window.state === "fullscreen");
    fullscreenWindowId = fullscreenWindow?.id ?? null;

    if (listenersRegistered) return;

    chrome.windows.onBoundsChanged.addListener(

        async (window) => {

            if (
    !await pauseFullscreenEnabledHandler()
) {
    return;
}

            if (window.state === "fullscreen") {

                fullscreenWindowId =
                    window.id;

                return;

            }

            if (

                fullscreenWindowId !== null &&

                fullscreenWindowId === window.id &&

                window.state !== "fullscreen"

            ) {

                fullscreenWindowId = null;

                if (
                    pendingReminderAfterFullscreen
                ) {

                    pendingReminderAfterFullscreen =
                        false;

                    await openReminderHandler();

                }

            }

        }

    );

    chrome.windows.onRemoved.addListener(

        async (windowId) => {

            if (fullscreenWindowId !== null && fullscreenWindowId === windowId) {

                fullscreenWindowId = null;

                if (pendingReminderAfterFullscreen) {

                    pendingReminderAfterFullscreen = false;

                    await openReminderHandler();

                }

            }

        }

    );

    listenersRegistered = true;

}

/*
|--------------------------------------------------------------------------
| State
|--------------------------------------------------------------------------
*/

export function isFullscreenActive() {

    return fullscreenWindowId !== null;

}

export function hasPendingReminder() {

    return pendingReminderAfterFullscreen;

}

/*
|--------------------------------------------------------------------------
| Actions
|--------------------------------------------------------------------------
*/

export function delayReminderUntilFullscreenEnds() {

    pendingReminderAfterFullscreen = true;

}

export function clearPendingReminder() {

    pendingReminderAfterFullscreen = false;

}

/*
|--------------------------------------------------------------------------
| Reset
|--------------------------------------------------------------------------
*/

export function resetFullscreenState() {

    fullscreenWindowId = null;

    pendingReminderAfterFullscreen = false;

}
