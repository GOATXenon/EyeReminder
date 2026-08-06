import { DEFAULT_STORAGE } from "./constants.js";

/*
|--------------------------------------------------------------------------
| Storage Initialization
|--------------------------------------------------------------------------
*/

export async function initializeStorage() {

    const existing =
        await chrome.storage.local.get();

    if (
        Object.keys(existing).length === 0
    ) {

        const defaults =
            createDefaultStorage();

        await chrome.storage.local.set(
            defaults
        );

        return defaults;

    }

    const merged =
        mergeDefaults(
            createDefaultStorage(),
            existing
        );

    await chrome.storage.local.set(
        merged
    );

    return merged;

}

/*
|--------------------------------------------------------------------------
| Default Storage
|--------------------------------------------------------------------------
*/

function createDefaultStorage() {

    const today =
        getTodayKey();

    return {

        ...DEFAULT_STORAGE,

        statistics: {

            ...DEFAULT_STORAGE.statistics,

            currentDay: today,

            remindersToday: 0,

            completedBreaksToday: 0,

            skippedBreaksToday: 0,

            snoozedBreaksToday: 0,

            totalReminders: 0,

            totalCompletedBreaks: 0,

            totalSkippedBreaks: 0,

            totalSnoozedBreaks: 0

        }

    };

}

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function getTodayKey() {

    return new Date()
        .toISOString()
        .split("T")[0];

}

function mergeDefaults(
    defaults,
    values
) {

    const result = {

        ...defaults

    };

    for (const key in values) {

        if (

            typeof values[key] === "object" &&

            values[key] !== null &&

            !Array.isArray(values[key])

        ) {

            result[key] = mergeDefaults(

                defaults[key] ?? {},

                values[key]

            );

        } else {

            result[key] = values[key];

        }

    }

    return result;

}