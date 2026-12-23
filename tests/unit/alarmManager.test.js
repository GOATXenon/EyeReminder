import { describe, it, expect, beforeEach, vi } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';
import { REMINDER_ALARM_NAME } from '../../background/constants.js';
import { initializeReminderAlarm, scheduleNextReminder, cancelReminderAlarm, recreateReminderAlarm, reminderAlarmExists, ensureSingleReminderAlarm } from '../../background/alarmManager.js';

global.chrome = chromeMock;

describe('alarmManager', () => {
    beforeEach(() => {
        chromeMock.alarms.alarms.clear();
        chromeMock.storage.data = {};
    });

    describe('initializeReminderAlarm', () => {
        it('should return null and cancel alarm when reminders disabled', async () => {
            chromeMock.storage.data = {
                settings: { remindersEnabled: false }
            };

            const result = await initializeReminderAlarm();

            expect(result).toBeNull();
            expect(chromeMock.alarms.alarms.size).toBe(0);
        });

        it('should restore existing alarm from Chrome', async () => {
            const scheduledTime = Date.now() + 600000;
            chromeMock.alarms.alarms.set(REMINDER_ALARM_NAME, { name: REMINDER_ALARM_NAME, scheduledTime });

            const result = await initializeReminderAlarm();

            expect(result).toBeTruthy();
            expect(result.scheduledTime).toBe(scheduledTime);
        });

        it('should schedule new reminder when no alarm exists', async () => {
            chromeMock.storage.data = {
                settings: { remindersEnabled: true, reminderInterval: 20 }
            };

            const result = await initializeReminderAlarm();

            expect(result).toBeTruthy();
            expect(result.scheduledTime).toBeGreaterThan(Date.now());
        });
    });

    describe('scheduleNextReminder', () => {
        it('should create alarm with when timestamp', async () => {
            chromeMock.storage.data = {
                settings: { remindersEnabled: true, reminderInterval: 30 }
            };

            const result = await scheduleNextReminder(30);

            expect(result).toBeTruthy();
            const alarm = chromeMock.alarms.alarms.get(REMINDER_ALARM_NAME);
            expect(alarm).toBeTruthy();
            expect(alarm.scheduledTime).toBeGreaterThan(Date.now());
            // Should be roughly 30 minutes from now
            const expected = Date.now() + 30 * 60 * 1000;
            expect(alarm.scheduledTime).toBeGreaterThanOrEqual(expected - 1000); // within 1 second
        });

        it('should cancel existing alarm before creating new one', async () => {
            const oldTime = Date.now() - 1000;
            chromeMock.alarms.alarms.set(REMINDER_ALARM_NAME, { name: REMINDER_ALARM_NAME, scheduledTime: oldTime });
            chromeMock.storage.data = { settings: { remindersEnabled: true, reminderInterval: 20 } };

            await scheduleNextReminder(20);

            const alarm = chromeMock.alarms.alarms.get(REMINDER_ALARM_NAME);
            expect(alarm.scheduledTime).toBeGreaterThan(oldTime);
        });

        it('should return null when reminders disabled', async () => {
            chromeMock.storage.data = { settings: { remindersEnabled: false } };

            const result = await scheduleNextReminder(20);

            expect(result).toBeNull();
        });

        it('should use validDelay fallback when interval is invalid', async () => {
            chromeMock.storage.data = { settings: { remindersEnabled: true, reminderInterval: 20 } };

            // Should use DEFAULT_REMINDER_INTERVAL (20) for invalid values
            const result = await scheduleNextReminder(null);

            expect(result).toBeTruthy();
            const alarm = chromeMock.alarms.alarms.get(REMINDER_ALARM_NAME);
            expect(alarm.scheduledTime).toBeGreaterThan(Date.now());
        });

        it('should set runtime schedule with kind', async () => {
            chromeMock.storage.data = { settings: { remindersEnabled: true, reminderInterval: 15 } };

            await scheduleNextReminder(15, 'snooze');

            const { runtime } = await chromeMock.storage.local.get('runtime');
            expect(runtime.nextReminderAt).toBeGreaterThan(Date.now());
            expect(runtime.reminderScheduleKind).toBe('snooze');
        });

        it('should throw if alarm creation fails', async () => {
            // Mock alarms.create to fail silently (no alarm added)
            const originalCreate = chromeMock.alarms.create.bind(chromeMock.alarms);
            chromeMock.alarms.create = vi.fn(() => {});

            chromeMock.storage.data = { settings: { remindersEnabled: true, reminderInterval: 20 } };

            await expect(scheduleNextReminder(20)).rejects.toThrow('Reminder alarm was not created.');

            chromeMock.alarms.create = originalCreate;
        });
    });

    describe('cancelReminderAlarm', () => {
        it('should clear the alarm and reset runtime', async () => {
            chromeMock.alarms.alarms.set(REMINDER_ALARM_NAME, { name: REMINDER_ALARM_NAME, scheduledTime: Date.now() + 600000 });
            chromeMock.storage.data = {
                runtime: { nextReminderAt: Date.now() + 600000, reminderScheduleKind: 'reminder' }
            };

            const cleared = await cancelReminderAlarm();

            expect(cleared).toBe(true);
            expect(chromeMock.alarms.alarms.size).toBe(0);
            const { runtime } = await chromeMock.storage.local.get('runtime');
            expect(runtime.nextReminderAt).toBeNull();
            expect(runtime.reminderScheduleKind).toBeNull();
        });

        it('should return false if no alarm existed', async () => {
            const cleared = await cancelReminderAlarm();
            expect(cleared).toBe(false);
        });
    });

    describe('recreateReminderAlarm', () => {
        it('should schedule next reminder using stored settings', async () => {
            chromeMock.storage.data = { settings: { remindersEnabled: true, reminderInterval: 25 } };

            const result = await recreateReminderAlarm();

            expect(result).toBeTruthy();
            const alarm = chromeMock.alarms.alarms.get(REMINDER_ALARM_NAME);
            expect(alarm.scheduledTime).toBeGreaterThan(Date.now());
        });
    });

    describe('reminderAlarmExists', () => {
        it('should return true when alarm exists', async () => {
            chromeMock.alarms.alarms.set(REMINDER_ALARM_NAME, { name: REMINDER_ALARM_NAME, scheduledTime: Date.now() + 600000 });

            const exists = await reminderAlarmExists();
            expect(exists).toBe(true);
        });

        it('should return false when alarm does not exist', async () => {
            const exists = await reminderAlarmExists();
            expect(exists).toBe(false);
        });
    });

    describe('ensureSingleReminderAlarm', () => {
        it('should call initializeReminderAlarm', async () => {
            const result = await ensureSingleReminderAlarm();
            // Should behave like initializeReminderAlarm
            expect(typeof result).toBe('object');
        });
    });
});