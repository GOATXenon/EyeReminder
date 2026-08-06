import { MESSAGE_TYPES } from "../shared/messages.js";
import { sendRuntimeMessage } from "../shared/runtime.js";
import { STORAGE_KEYS, TIMER } from "../shared/uiConstants.js";

const elements = {
    countdown: document.getElementById("countdown"),
    completeActions: document.getElementById("completeActions"),
    completeButton: document.getElementById("completeButton"),
    snooze5Button: document.getElementById("snooze5Button"),
    snooze10Button: document.getElementById("snooze10Button"),
    skipButton: document.getElementById("skipButton"),
    completeSound: document.getElementById("completeSound")
};

let remainingSeconds = TIMER.DEFAULT_BREAK_DURATION;
let enableSounds = true;
let autoCloseReminder = true;
let intervalId = null;
let countdownFinished = false;
let completionSoundPlayed = false;
let completionState = "idle";

function updateCountdown() {
    elements.countdown.textContent = Math.max(0, remainingSeconds);
}

function startCountdown() {
    clearInterval(intervalId);
    updateCountdown();
    intervalId = setInterval(() => {
        remainingSeconds = Math.max(0, remainingSeconds - 1);
        updateCountdown();
        if (remainingSeconds === 0) {
            clearInterval(intervalId);
            handleCountdownFinished();
        }
    }, 1000);
}

function updateCompleteButton() {
    elements.completeActions.hidden = autoCloseReminder;
}

async function waitForSoundToFinish(sound) {
    const duration = Number(sound.duration);
    const hasDuration = Number.isFinite(duration) && duration > 0;

    await new Promise((resolve) => {
        let settled = false;
        let timeoutId = null;
        const finish = () => {
            if (settled) return;
            settled = true;
            sound.removeEventListener("ended", finish);
            sound.removeEventListener("error", finish);
            if (timeoutId !== null) window.clearTimeout(timeoutId);
            resolve();
        };
        sound.addEventListener("ended", finish, { once: true });
        sound.addEventListener("error", finish, { once: true });
        if (!hasDuration) timeoutId = window.setTimeout(finish, 1000);
    });
}

async function playCompletionSound() {
    if (!enableSounds || completionSoundPlayed) return;
    completionSoundPlayed = true;
    try {
        elements.completeSound.currentTime = 0;
        await elements.completeSound.play();
        console.log("[Reminder] sound played", { label: "complete" });
        await waitForSoundToFinish(elements.completeSound);
    } catch (error) {
        console.warn("[Reminder] sound could not play", { label: "complete", error });
    }
}

async function sendMessage(type) {
    try {
        await sendRuntimeMessage(type);
    } catch (error) {
        console.error("[Reminder] action failed", error);
    }
}

async function completeBreak(source = "manual") {
    if (completionState === "pending" || completionState === "completed") {
        console.log("[Reminder] completion ignored", { source, state: completionState });
        return;
    }

    completionState = "pending";
    if (source === "manual") {
        console.log("[Reminder] manual completion started", { source });
    } else {
        console.log("[Reminder] automatic completion started", { source });
    }

    try {
        await sendMessage(MESSAGE_TYPES.COMPLETE_BREAK);
        completionState = "completed";
    } catch (error) {
        completionState = "idle";
        throw error;
    }
}

async function handleCountdownFinished() {
    if (countdownFinished) return;
    countdownFinished = true;
    const shouldAutoClose = autoCloseReminder;
    console.log("[Reminder] countdown completed", { remainingSeconds });
    await playCompletionSound();
    if (shouldAutoClose) await completeBreak("automatic");
}

elements.completeButton.addEventListener("click", () => completeBreak("manual"));
elements.snooze5Button.addEventListener("click", () => sendMessage(MESSAGE_TYPES.SNOOZE_5_MINUTES));
elements.snooze10Button.addEventListener("click", () => sendMessage(MESSAGE_TYPES.SNOOZE_10_MINUTES));
elements.skipButton.addEventListener("click", () => sendMessage(MESSAGE_TYPES.SKIP_CURRENT_REMINDER));

window.addEventListener("blur", async () => {
    console.log("[Reminder] lost focus", { windowId: window.name || "current" });
    try {
        const currentWindow = await chrome.windows.getCurrent();
        await chrome.windows.update(currentWindow.id, { drawAttention: true });
    } catch (error) {
        console.warn("[Reminder] unable to draw attention", error);
    }
});

window.addEventListener("focus", () => {
    console.log("[Reminder] regained focus", { windowId: window.name || "current" });
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes[STORAGE_KEYS.SETTINGS]) return;
    const settings = changes[STORAGE_KEYS.SETTINGS].newValue;
    enableSounds = settings?.enableSounds !== false;
    autoCloseReminder = settings?.autoCloseReminder !== false;
    updateCompleteButton();
    const duration = Number(settings?.breakDuration);
    if (Number.isFinite(duration) && !countdownFinished) {
        remainingSeconds = Math.max(TIMER.MIN_BREAK_DURATION, Math.min(TIMER.MAX_BREAK_DURATION, duration));
        startCountdown();
        console.log("[Reminder] break duration updated", { remainingSeconds });
    }
});

(async () => {
    const { settings = {} } = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
    enableSounds = settings.enableSounds !== false;
    autoCloseReminder = settings.autoCloseReminder !== false;
    updateCompleteButton();
    const duration = Number(settings.breakDuration);
    remainingSeconds = Number.isFinite(duration)
        ? Math.max(TIMER.MIN_BREAK_DURATION, Math.min(TIMER.MAX_BREAK_DURATION, duration))
        : TIMER.DEFAULT_BREAK_DURATION;
    console.log("[Reminder] opened", { windowId: window.name || "current" });
    startCountdown();
})();
