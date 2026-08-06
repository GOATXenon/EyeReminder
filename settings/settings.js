import {
    STORAGE_KEYS,
    TIMER
} from "../shared/uiConstants.js";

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

    reminderInterval:
        document.getElementById("reminderInterval"),

    reminderIntervalValue:
        document.getElementById("reminderIntervalValue"),

    breakDuration:
        document.getElementById("breakDuration"),

    breakDurationValue:
        document.getElementById("breakDurationValue"),

    enableSounds:
        document.getElementById("enableSounds"),

    autoCloseReminder:
        document.getElementById("autoCloseReminder"),

    autoStart:
        document.getElementById("autoStart"),

    pauseFullscreen:
        document.getElementById("pauseFullscreen"),

    theme:
        document.getElementById("theme"),

    resetDefaultsButton:
        document.getElementById("resetDefaultsButton"),

    saveStatus:
        document.getElementById("saveStatus")

};

/*
|--------------------------------------------------------------------------
| Defaults
|--------------------------------------------------------------------------
*/

const DEFAULT_SETTINGS = {

    remindersEnabled: true,

    reminderInterval:
        TIMER.DEFAULT_REMINDER_INTERVAL,

    breakDuration:
        TIMER.DEFAULT_BREAK_DURATION,

    enableSounds: true,

    autoCloseReminder: true,

    autoStart: false,

    pauseFullscreen: true,

    theme: "system"

};

let saveStatusTimeout = null;

let remindersEnabled = true;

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

    await loadSettings();

    bindEvents();

}

async function loadSettings() {

    const result =
        await chrome.storage.local.get(
            STORAGE_KEYS.SETTINGS
        );

    const settings = {

        ...DEFAULT_SETTINGS,

        ...(result[
            STORAGE_KEYS.SETTINGS
        ] || {})

    };

    remindersEnabled =
        settings.remindersEnabled !== false;

    elements.reminderInterval.value =
        settings.reminderInterval;

    elements.breakDuration.value =
        settings.breakDuration;

    elements.enableSounds.checked =
        settings.enableSounds;

    elements.autoCloseReminder.checked =
        settings.autoCloseReminder;

    elements.autoStart.checked =
        settings.autoStart;

    elements.pauseFullscreen.checked =
        settings.pauseFullscreen;

    elements.theme.value =
        settings.theme;

    updateLabels();

}

/*
|--------------------------------------------------------------------------
| Events
|--------------------------------------------------------------------------
*/

function bindEvents() {

    elements.reminderInterval.addEventListener(
        "input",
        handleSliderInput
    );

    elements.breakDuration.addEventListener(
        "input",
        handleSliderInput
    );

    elements.enableSounds.addEventListener(
        "change",
        saveSettings
    );

    elements.autoCloseReminder.addEventListener(
        "change",
        saveSettings
    );

    elements.autoStart.addEventListener(
        "change",
        saveSettings
    );

    elements.pauseFullscreen.addEventListener(
        "change",
        saveSettings
    );

    elements.theme.addEventListener(
        "change",
        saveSettings
    );

    elements.resetDefaultsButton.addEventListener(
        "click",
        resetDefaults
    );

}

function handleSliderInput() {

    updateLabels();

    saveSettings();

}

/*
|--------------------------------------------------------------------------
| Labels
|--------------------------------------------------------------------------
*/

function updateLabels() {

    elements.reminderIntervalValue.textContent =
        `${elements.reminderInterval.value} min`;

    elements.breakDurationValue.textContent =
        `${elements.breakDuration.value} sec`;

}

/*
|--------------------------------------------------------------------------
| Validation
|--------------------------------------------------------------------------
*/

function getValidatedSettings() {

    const reminderInterval =
        Math.min(
            120,
            Math.max(
                TIMER.MIN_REMINDER_INTERVAL,
                Number(
                    elements.reminderInterval.value
                ) || TIMER.DEFAULT_REMINDER_INTERVAL
            )
        );

    const breakDuration =
        Math.min(
            60,
            Math.max(
                10,
                Number(
                    elements.breakDuration.value
                ) || TIMER.DEFAULT_BREAK_DURATION
            )
        );

    const theme =
        [
            "system",
            "light",
            "dark"
        ].includes(
            elements.theme.value
        )
            ? elements.theme.value
            : "system";

    return {

        remindersEnabled,

        reminderInterval,

        breakDuration,

        enableSounds:
            Boolean(
                elements.enableSounds.checked
            ),

        autoCloseReminder:
            Boolean(
                elements.autoCloseReminder.checked
            ),

        autoStart:
            Boolean(
                elements.autoStart.checked
            ),

        pauseFullscreen:
            Boolean(
                elements.pauseFullscreen.checked
            ),

        theme

    };

}

/*
|--------------------------------------------------------------------------
| Save
|--------------------------------------------------------------------------
*/

async function saveSettings() {

    const settings =
        getValidatedSettings();

    elements.reminderInterval.value =
        settings.reminderInterval;

    elements.breakDuration.value =
        settings.breakDuration;

    updateLabels();

    await chrome.storage.local.set({

        [STORAGE_KEYS.SETTINGS]:
            settings

    });

    try {

        await sendRuntimeMessage(

    MESSAGE_TYPES.SETTINGS_UPDATED,

    {

        settings

    }

);

    } catch (error) {

        console.warn(
            "Unable to notify background.",
            error
        );

    }

    showSavedStatus();

}

/*
|--------------------------------------------------------------------------
| Reset
|--------------------------------------------------------------------------
*/

async function resetDefaults() {

    elements.reminderInterval.value =
        DEFAULT_SETTINGS.reminderInterval;

    elements.breakDuration.value =
        DEFAULT_SETTINGS.breakDuration;

    elements.enableSounds.checked =
        DEFAULT_SETTINGS.enableSounds;

    elements.autoCloseReminder.checked =
        DEFAULT_SETTINGS.autoCloseReminder;

    elements.autoStart.checked =
        DEFAULT_SETTINGS.autoStart;

    elements.pauseFullscreen.checked =
        DEFAULT_SETTINGS.pauseFullscreen;

    elements.theme.value =
        DEFAULT_SETTINGS.theme;

    updateLabels();

    await saveSettings();

}

/*
|--------------------------------------------------------------------------
| Save Status
|--------------------------------------------------------------------------
*/

function showSavedStatus() {

    elements.saveStatus.textContent =
        "Saved";

    clearTimeout(
        saveStatusTimeout
    );

    saveStatusTimeout =
        window.setTimeout(() => {

            elements.saveStatus.textContent =
                "Auto Save";

        }, 1500);

}
