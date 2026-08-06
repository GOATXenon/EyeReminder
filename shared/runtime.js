/*
|--------------------------------------------------------------------------
| Runtime Messaging Helper
|--------------------------------------------------------------------------
|
| This module is the only place where UI pages communicate with the
| background service worker.
|
| Future runtime response changes should only be implemented here.
|
*/

export async function sendRuntimeMessage(
    type,
    payload = {}
) {

    return chrome.runtime.sendMessage({

        type,

        ...payload

    });

}