"use strict";

import {
    MESSAGE_TYPES
} from "../shared/messages.js";

import {
    sendRuntimeMessage
} from "../shared/runtime.js";

/*
|--------------------------------------------------------------------------
| Cached Elements
|--------------------------------------------------------------------------
*/

const elements = {

    countdownValue: null,

    countdownStatus: null,

    remindersEnabled: null,

    remindersToday: null,

    completedBreaks: null,

    skippedBreaks: null,

    snoozedBreaks: null,

    takeBreakButton: null,

    skipReminderButton: null,

    settingsButton: null

};

/*
|--------------------------------------------------------------------------
| State
|--------------------------------------------------------------------------
*/

const state = {
    countdownTimer: null,
    nextReminderTimestamp: null,
    remindersEnabled: true
};

/*
|--------------------------------------------------------------------------
| Initialization
|--------------------------------------------------------------------------
*/

document.addEventListener(
    "DOMContentLoaded",
    initialize
);

async function initialize() {

    cacheElements();

    bindEvents();

    await loadPopupData();

    startCountdownRefresh();

}

/*
|--------------------------------------------------------------------------
| DOM
|--------------------------------------------------------------------------
*/

function cacheElements() {

    elements.countdownValue =
        document.getElementById(
            "countdownValue"
        );

    elements.countdownStatus =
        document.getElementById(
            "countdownStatus"
        );

    elements.remindersEnabled =
        document.getElementById(
            "remindersEnabled"
        );

	elements.remindersToday =
    document.getElementById(
        "remindersToday"
    );

    elements.completedBreaks =
        document.getElementById(
            "completedBreaks"
        );

	elements.skippedBreaks =
    document.getElementById(
        "skippedBreaks"
    );

elements.snoozedBreaks =
    document.getElementById(
        "snoozedBreaks"
    );

    elements.takeBreakButton =
        document.getElementById(
            "takeBreakButton"
        );

    elements.skipReminderButton =
        document.getElementById(
            "skipReminderButton"
        );

    elements.settingsButton =
        document.getElementById(
            "settingsButton"
        );

}

/*
|--------------------------------------------------------------------------
| Events
|--------------------------------------------------------------------------
*/

function bindEvents() {

    elements.remindersEnabled.addEventListener(
        "change",
        handleRemindersEnabledChange
    );

    elements.takeBreakButton.addEventListener(
        "click",
        handleTakeBreak
    );

    elements.skipReminderButton.addEventListener(
        "click",
        handleSkipReminder
    );

    elements.settingsButton.addEventListener(
        "click",
        openSettings
    );

}

/*
|--------------------------------------------------------------------------
| Data
|--------------------------------------------------------------------------
*/

async function loadPopupData() {

    if (
        typeof chrome === "undefined" ||
        !chrome.runtime?.sendMessage
    ) {
        return;
    }

    try {

        const appState =
    await sendRuntimeMessage(
        MESSAGE_TYPES.GET_APP_STATE
    );

        if (!appState) {
            return;
        }

        const {
            runtime,
            settings,
            statistics
        } = appState;

        elements.remindersToday.textContent =
    statistics.remindersToday;

elements.completedBreaks.textContent =
    statistics.completedBreaksToday;

elements.skippedBreaks.textContent =
    statistics.skippedBreaksToday;

elements.snoozedBreaks.textContent =
    statistics.snoozedBreaksToday;

        state.remindersEnabled =
            settings?.remindersEnabled !== false;

        elements.remindersEnabled.checked =
            state.remindersEnabled;

        state.nextReminderTimestamp =
            runtime?.nextReminderAt ?? null;

        console.log("[Reminder] countdown updated", {
            nextReminderAt: state.nextReminderTimestamp
        });

        updateCountdown();

    } catch (error) {

        console.error(
            "Unable to load popup data.",
            error
        );

    }

}

/*
|--------------------------------------------------------------------------
| Countdown
|--------------------------------------------------------------------------
*/

function startCountdownRefresh() {

    updateCountdown();

    state.countdownTimer =
        window.setInterval(
            updateCountdown,
            1000
        );

}

function updateCountdown() {

    if (!state.remindersEnabled) {

        elements.countdownValue.textContent =
            "--:--";

        elements.countdownStatus.textContent =
            "Reminders turned off";

        return;

    }

    if (!state.nextReminderTimestamp) {

        elements.countdownValue.textContent =
            "--:--";

        elements.countdownStatus.textContent =
            "Reminder is active";

        return;

    }

    const remainingMilliseconds =
        Math.max(
            0,
            state.nextReminderTimestamp -
            Date.now()
        );

    const totalSeconds =
        Math.floor(
            remainingMilliseconds / 1000
        );

    const minutes =
        Math.floor(
            totalSeconds / 60
        );

    const seconds =
        totalSeconds % 60;

    elements.countdownValue.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    elements.countdownStatus.textContent = "Until next reminder";

}

/*
|--------------------------------------------------------------------------
| Actions
|--------------------------------------------------------------------------
*/

async function handleTakeBreak() {

    try {

        await sendRuntimeMessage(
    MESSAGE_TYPES.OPEN_REMINDER
);

    } catch (error) {

        console.error(error);

    }

    window.close();

}

async function handleSkipReminder() {

    try {

        await sendRuntimeMessage(
    MESSAGE_TYPES.SKIP_NEXT_REMINDER
);

    } catch (error) {

        console.error(error);

    }

    window.close();

}

function openSettings() {

    if (
        chrome.runtime.openOptionsPage
    ) {

        chrome.runtime.openOptionsPage();

        return;

    }

    chrome.tabs.create({

        url: "settings/settings.html"

    });

}

async function handleRemindersEnabledChange() {

    const remindersEnabled =
        elements.remindersEnabled.checked;

    try {

        const response =
            await sendRuntimeMessage(
                MESSAGE_TYPES.SET_REMINDERS_ENABLED,
                {
                    remindersEnabled
                }
            );

        if (!response?.success) {
            throw new Error(
                "Unable to update reminder status."
            );
        }

        state.remindersEnabled =
            remindersEnabled;

        state.nextReminderTimestamp = remindersEnabled
            ? null
            : state.nextReminderTimestamp;

        await loadPopupData();

        updateCountdown();

    } catch (error) {

        elements.remindersEnabled.checked =
            state.remindersEnabled;

        console.error(
            "Unable to update reminder status.",
            error
        );

    }

}

chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.runtime || changes.settings) loadPopupData();
});
