import {
    STORAGE_KEYS
} from "../shared/uiConstants.js";

function getTodayKey() {

    return new Date().toLocaleDateString("en-CA");

}

/*
|--------------------------------------------------------------------------
| Initialization
|--------------------------------------------------------------------------
*/

export function initializeStatisticsManager() {

    /*
     * Reserved for future initialization.
     */

}

/*
|--------------------------------------------------------------------------
| Public API
|--------------------------------------------------------------------------
*/

export async function getStatistics() {

    return await loadStatistics();

}

export async function recordReminder() {

    const statistics =
        await loadStatistics();

    statistics.remindersToday++;

    statistics.totalReminders++;

    await saveStatistics(
        statistics
    );

}

export async function recordCompleted() {

    await updateStatistic(
        "completed"
    );

}

export async function recordSkipped() {

    await updateStatistic(
        "skipped"
    );

}

export async function recordSnoozed() {

    await updateStatistic(
        "snoozed"
    );

}

/*
|--------------------------------------------------------------------------
| Internal
|--------------------------------------------------------------------------
*/

async function loadStatistics() {

    let {
        statistics
    } = await chrome.storage.local.get(
        STORAGE_KEYS.STATISTICS
    );

    statistics =
        await resetStatisticsIfNeeded(
            statistics
        );

    return statistics;

}

async function saveStatistics(
    statistics
) {

    await chrome.storage.local.set({

        [STORAGE_KEYS.STATISTICS]:
            statistics

    });

}

async function resetStatisticsIfNeeded(
    statistics
) {

    if (!statistics) {

        return statistics;

    }

    const today = getTodayKey();

    if (
        statistics.currentDay ===
        today
    ) {

        return statistics;

    }

    const updated = {

        ...statistics,

        currentDay: today,

        remindersToday: 0,

        completedBreaksToday: 0,

        skippedBreaksToday: 0,

        snoozedBreaksToday: 0

    };

    await saveStatistics(
        updated
    );

    return updated;

}

async function updateStatistic(
    type
) {

    const statistics =
        await loadStatistics();

    switch (type) {

        case "completed":

            statistics.completedBreaksToday++;

            statistics.totalCompletedBreaks++;

            statistics.lastCompletedBreak =
                Date.now();

            break;

        case "skipped":

            statistics.skippedBreaksToday++;

            statistics.totalSkippedBreaks++;

            break;

        case "snoozed":

            statistics.snoozedBreaksToday++;

            statistics.totalSnoozedBreaks++;

            break;

    }

    await saveStatistics(
        statistics
    );

}