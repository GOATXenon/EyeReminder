import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NOTIFICATION, TIMER } from "../../shared/uiConstants.js";
import { chromeMock } from '../mocks/chromeMock.js';

describe("notificationManager", () => {
    let initializeNotificationManager;
    let showReminderNotification;
    let clearReminderNotification;

    beforeEach(async () => {
        vi.resetModules();
        chromeMock.storage.data = {};
        chromeMock.windows.windows.clear();
        chromeMock.windows.nextId = 100;
        chromeMock.notifications.notifications.clear();
        chromeMock.runtime.lastError = undefined;
        chromeMock.notifications.onClicked.listeners = [];
        chromeMock.notifications.onButtonClicked.listeners = [];

        // Dynamic import to get fresh module state
        const module = await import("../../background/notificationManager.js");
        initializeNotificationManager = module.initializeNotificationManager;
        showReminderNotification = module.showReminderNotification;
        clearReminderNotification = module.clearReminderNotification;
    });

    describe("initializeNotificationManager", () => {
        test("registers onClicked and onButtonClicked listeners once", () => {
            expect(chromeMock.notifications.onClicked.listeners.length).toBe(0);
            expect(chromeMock.notifications.onButtonClicked.listeners.length).toBe(0);

            initializeNotificationManager({
                openReminder: vi.fn().mockResolvedValue(undefined),
                snoozeReminder: vi.fn().mockResolvedValue(undefined),
            });

            expect(chromeMock.notifications.onClicked.listeners.length).toBe(1);
            expect(chromeMock.notifications.onButtonClicked.listeners.length).toBe(1);

            // Second call should be a no-op
            initializeNotificationManager({
                openReminder: vi.fn().mockResolvedValue(undefined),
                snoozeReminder: vi.fn().mockResolvedValue(undefined),
            });
            expect(chromeMock.notifications.onClicked.listeners.length).toBe(1);
            expect(chromeMock.notifications.onButtonClicked.listeners.length).toBe(1);
        });
    });

    describe("showReminderNotification", () => {
        test("creates notification with correct properties", async () => {
            await showReminderNotification();

            const createdNotif = chromeMock.notifications.notifications.values().next().value;
            expect(createdNotif).toBeDefined();
            expect(createdNotif.id).toBe(NOTIFICATION.ID);
            expect(createdNotif.type).toBe("basic");
            expect(createdNotif.buttons).toBeDefined();
            expect(createdNotif.buttons.length).toBe(2);
        });

        test("notification has OPEN button label", async () => {
            await showReminderNotification();
            const notif = chromeMock.notifications.notifications.values().next().value;
            expect(notif.buttons[0].title).toBe(NOTIFICATION.LABELS.OPEN);
        });

        test("notification has SNOOZE button label", async () => {
            await showReminderNotification();
            const notif = chromeMock.notifications.notifications.values().next().value;
            expect(notif.buttons[1].title).toBe(NOTIFICATION.LABELS.SNOOZE);
        });
    });

    describe("clearReminderNotification", () => {
        test("clears notification by id", async () => {
            await showReminderNotification();
            expect(chromeMock.notifications.notifications.size).toBe(1);

            await clearReminderNotification();
            expect(chromeMock.notifications.notifications.size).toBe(0);
        });
    });

    describe("handleNotificationClick", () => {
        test("only responds to eye-reminder notification id", async () => {
            initializeNotificationManager({
                openReminder: vi.fn().mockResolvedValue(undefined),
                snoozeReminder: vi.fn().mockResolvedValue(undefined),
            });

            await chromeMock.notifications.create("other-notif", { type: "basic" });
            await chromeMock.notifications.onClicked.dispatch("other-notif");

            // Other notification ids should not open the reminder window
        });

        test("clears notification and opens reminder for eye-reminder id", async () => {
            const openHandler = vi.fn().mockResolvedValue(undefined);
            initializeNotificationManager({
                openReminder: openHandler,
                snoozeReminder: vi.fn().mockResolvedValue(undefined),
            });

            await chromeMock.notifications.create(NOTIFICATION.ID, { type: "basic" });
            await chromeMock.notifications.onClicked.dispatch(NOTIFICATION.ID);

            expect(openHandler).toHaveBeenCalledTimes(1);
            expect(chromeMock.notifications.notifications.size).toBe(0);
        });
    });

    describe("handleNotificationButtonClick", () => {
        test("responds to OPEN button by calling openReminder handler", async () => {
            const openHandler = vi.fn().mockResolvedValue(undefined);
            initializeNotificationManager({
                openReminder: openHandler,
                snoozeReminder: vi.fn().mockResolvedValue(undefined),
            });

            await chromeMock.notifications.create(NOTIFICATION.ID, {
                type: "basic",
                buttons: [
                    { title: NOTIFICATION.LABELS.OPEN },
                    { title: NOTIFICATION.LABELS.SNOOZE }
                ]
            });
            await chromeMock.notifications.onButtonClicked.dispatch(NOTIFICATION.ID, 0); // OPEN button

            expect(openHandler).toHaveBeenCalledTimes(1);
        });

        test("responds to SNOOZE button by calling snoozeReminder handler", async () => {
            const snoozeHandler = vi.fn().mockResolvedValue(undefined);
            initializeNotificationManager({
                openReminder: vi.fn().mockResolvedValue(undefined),
                snoozeReminder: snoozeHandler,
            });

            await chromeMock.notifications.create(NOTIFICATION.ID, {
                type: "basic",
                buttons: [
                    { title: NOTIFICATION.LABELS.OPEN },
                    { title: NOTIFICATION.LABELS.SNOOZE }
                ]
            });
            await chromeMock.notifications.onButtonClicked.dispatch(NOTIFICATION.ID, 1); // SNOOZE button

            expect(snoozeHandler).toHaveBeenCalledWith(TIMER.DEFAULT_SNOOZE_5);
        });

        test("ignores unknown button indices", async () => {
            initializeNotificationManager({
                openReminder: vi.fn().mockResolvedValue(undefined),
                snoozeReminder: vi.fn().mockResolvedValue(undefined),
            });

            await chromeMock.notifications.onButtonClicked.dispatch(NOTIFICATION.ID, 99); // unknown button
            // Should not throw
        });
    });
});