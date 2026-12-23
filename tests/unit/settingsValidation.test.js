import { MESSAGE_TYPES } from "../../shared/messages.js";
import { STORAGE_KEYS, TIMER } from "../../shared/uiConstants.js";
import { chromeMock } from "../mocks/chromeMock.js";

let sendBackgroundReady;

beforeAll(async () => {
    // Dynamically import background.js so its onMessage listener registers
    // after chromeMock.reset() clears listeners in beforeEach
    await import("../../background/background.js");
});

const sendMessage = (message) => new Promise((resolve) => {
    chromeMock.runtime.onMessage.dispatch(message, {}, resolve);
});

const updateSettings = (overrides) => sendMessage({
    type: MESSAGE_TYPES.SETTINGS_UPDATED,
    settings: {
        remindersEnabled: true,
        reminderInterval: 20,
        breakDuration: 20,
        enableSounds: true,
        autoCloseReminder: true,
        autoStart: false,
        pauseFullscreen: true,
        theme: "system",
        ...overrides,
    },
});

describe("settingsValidation (applySettingsUpdate via message router)", () => {
    beforeEach(() => {
        chromeMock.reset();
        chromeMock.storage.data = {};
        chromeMock.windows.windows.clear();
        chromeMock.alarms.alarms.clear();
    });

    describe("reminderInterval clamping", () => {
        test("clamps values below minimum (2) up to 2", async () => {
            await updateSettings({ reminderInterval: 1 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(2);
        });

        test("clamps negative values to 2", async () => {
            await updateSettings({ reminderInterval: -50 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(2);
        });

        test("clamps values above maximum (120) down to 120", async () => {
            await updateSettings({ reminderInterval: 500 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(120);
        });

        test("falls back to default 20 for non-numeric values", async () => {
            await updateSettings({ reminderInterval: "not-a-number" });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(20);
        });

        test("falls back to default 20 for NaN", async () => {
            await updateSettings({ reminderInterval: NaN });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(20);
        });

        test("preserves valid value within range", async () => {
            await updateSettings({ reminderInterval: 45 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(45);
        });

        test("numeric strings are coerced", async () => {
            await updateSettings({ reminderInterval: "30" });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(30);
        });
    });

    describe("breakDuration clamping", () => {
        test("clamps values below minimum (10) up to 10", async () => {
            await updateSettings({ breakDuration: 3 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.breakDuration).toBe(10);
        });

        test("clamps values above maximum (60) down to 60", async () => {
            await updateSettings({ breakDuration: 300 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.breakDuration).toBe(60);
        });

        test("falls back to default 20 for non-numeric values", async () => {
            await updateSettings({ breakDuration: null });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.breakDuration).toBe(20);
        });

        test("preserves valid value within range", async () => {
            await updateSettings({ breakDuration: 30 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.breakDuration).toBe(30);
        });
    });

    describe("boolean coercion", () => {
        test("remindersEnabled defaults to true when undefined", async () => {
            await updateSettings({ remindersEnabled: undefined });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.remindersEnabled).toBe(true);
        });

        test("remindersEnabled preserves explicit false", async () => {
            await updateSettings({ remindersEnabled: false });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.remindersEnabled).toBe(false);
        });

        test("enableSounds coerces via Boolean()", async () => {
            await updateSettings({ enableSounds: 0 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.enableSounds).toBe(false);

            await updateSettings({ enableSounds: "yes" });
            const { settings: s2 } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(s2.enableSounds).toBe(true);
        });

        test("autoStart coerces via Boolean()", async () => {
            await updateSettings({ autoStart: 1 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.autoStart).toBe(true);
        });

        test("pauseFullscreen coerces via Boolean()", async () => {
            await updateSettings({ pauseFullscreen: 0 });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.pauseFullscreen).toBe(false);
        });

        test("autoCloseReminder defaults to true when undefined, preserves false", async () => {
            await updateSettings({ autoCloseReminder: undefined });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.autoCloseReminder).toBe(true);

            await updateSettings({ autoCloseReminder: false });
            const { settings: s2 } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(s2.autoCloseReminder).toBe(false);
        });
    });

    describe("theme validation", () => {
        test.each(["system", "light", "dark"])("accepts '%s'", async (theme) => {
            await updateSettings({ theme });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.theme).toBe(theme);
        });

        test("falls back to 'system' for invalid theme", async () => {
            await updateSettings({ theme: "neon" });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.theme).toBe("system");
        });

        test("falls back to 'system' for undefined theme", async () => {
            await updateSettings({ theme: undefined });
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.theme).toBe("system");
        });
    });

    describe("scheduling side effects", () => {
        test("schedules next reminder when reminders enabled", async () => {
            await updateSettings({ reminderInterval: 30 });
            const alarms = await chromeMock.alarms.getAll();
            expect(alarms.length).toBe(1);
            expect(alarms[0].name).toBe("eye-reminder-alarm");
        });

        test("cancels alarm when reminders disabled", async () => {
            await updateSettings({ remindersEnabled: true, reminderInterval: 30 });
            expect((await chromeMock.alarms.getAll()).length).toBe(1);

            await updateSettings({ remindersEnabled: false });
            expect((await chromeMock.alarms.getAll()).length).toBe(0);
        });
    });

    describe("null settings", () => {
        test("does nothing for null settings payload", async () => {
            chromeMock.storage.data[STORAGE_KEYS.SETTINGS] = { reminderInterval: 55 };
            const response = await sendMessage({
                type: MESSAGE_TYPES.SETTINGS_UPDATED,
                settings: null,
            });
            expect(response.success).toBe(true);
            const { settings } = await chromeMock.storage.local.get(STORAGE_KEYS.SETTINGS);
            expect(settings.reminderInterval).toBe(55);
        });
    });
});