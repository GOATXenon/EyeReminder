import { describe, it, expect } from 'vitest';
import { STORAGE_VERSION, REMINDER_ALARM_NAME, DEFAULT_STORAGE } from '../../background/constants.js';
import { TIMER, WINDOW, NOTIFICATION } from '../../shared/uiConstants.js';
import { MESSAGE_TYPES, REMINDER_RESULT } from '../../shared/messages.js';

describe('background/constants', () => {
    it('should have STORAGE_VERSION set to 1', () => {
        expect(STORAGE_VERSION).toBe(1);
    });

    it('should have REMINDER_ALARM_NAME set to "eye-reminder-alarm"', () => {
        expect(REMINDER_ALARM_NAME).toBe('eye-reminder-alarm');
    });
});

describe('TIMER constants', () => {
    it('should have DEFAULT_REMINDER_INTERVAL set to 20', () => {
        expect(TIMER.DEFAULT_REMINDER_INTERVAL).toBe(20);
    });

    it('should have MIN_REMINDER_INTERVAL set to 2', () => {
        expect(TIMER.MIN_REMINDER_INTERVAL).toBe(2);
    });

    it('should have MIN_BREAK_DURATION set to 10', () => {
        expect(TIMER.MIN_BREAK_DURATION).toBe(10);
    });

    it('should have MAX_BREAK_DURATION set to 60', () => {
        expect(TIMER.MAX_BREAK_DURATION).toBe(60);
    });
});

describe('DEFAULT_STORAGE structure', () => {
    it('should have version, settings, statistics, runtime', () => {
        expect(DEFAULT_STORAGE).toHaveProperty('version', 1);
        expect(DEFAULT_STORAGE).toHaveProperty('settings', expect.any(Object));
        expect(DEFAULT_STORAGE).toHaveProperty('statistics', expect.any(Object));
        expect(DEFAULT_STORAGE).toHaveProperty('runtime', expect.any(Object));
    });

    it('should have runtime keys', () => {
        expect(DEFAULT_STORAGE.runtime).toEqual({
            paused: false,
            nextReminderAt: null,
            reminderScheduleKind: null,
            pendingReminderAfterFullscreen: false,
            activeReminderWindowId: null,
            lastAlarm: null
        });
    });

    it('should have settings defaults', () => {
        expect(DEFAULT_STORAGE.settings.remindersEnabled).toBe(true);
        expect(DEFAULT_STORAGE.settings.reminderInterval).toBe(20);
        expect(DEFAULT_STORAGE.settings.breakDuration).toBe(20);
        expect(DEFAULT_STORAGE.settings.enableSounds).toBe(true);
        expect(DEFAULT_STORAGE.settings.autoCloseReminder).toBe(true);
        expect(DEFAULT_STORAGE.settings.autoStart).toBe(false);
        expect(DEFAULT_STORAGE.settings.pauseFullscreen).toBe(true);
        expect(DEFAULT_STORAGE.settings.theme).toBe('system');
    });
});

describe('MESSAGE_TYPES enum', () => {
    it('should define expected message types', () => {
        expect(MESSAGE_TYPES.GET_APP_STATE).toBe('GET_APP_STATE');
        expect(MESSAGE_TYPES.OPEN_REMINDER).toBe('OPEN_REMINDER');
        expect(MESSAGE_TYPES.SET_REMINDERS_ENABLED).toBe('SET_REMINDERS_ENABLED');
        expect(MESSAGE_TYPES.SKIP_NEXT_REMINDER).toBe('SKIP_NEXT_REMINDER');
        expect(MESSAGE_TYPES.SETTINGS_UPDATED).toBe('SETTINGS_UPDATED');
        expect(MESSAGE_TYPES.COMPLETE_BREAK).toBe('COMPLETE_BREAK');
        expect(MESSAGE_TYPES.SNOOZE_5_MINUTES).toBe('SNOOZE_5_MINUTES');
        expect(MESSAGE_TYPES.SNOOZE_10_MINUTES).toBe('SNOOZE_10_MINUTES');
        expect(MESSAGE_TYPES.SKIP_CURRENT_REMINDER).toBe('SKIP_CURRENT_REMINDER');
        expect(MESSAGE_TYPES.REMINDER_READY).toBe('REMINDER_READY');
        expect(MESSAGE_TYPES.REMINDER_FINISHED).toBe('REMINDER_FINISHED');
        expect(MESSAGE_TYPES.REMINDER_SKIPPED).toBe('REMINDER_SKIPPED');
        expect(MESSAGE_TYPES.REMINDER_SNOOZED).toBe('REMINDER_SNOOZED');
    });
});

describe('REMINDER_RESULT enum', () => {
    it('should have COMPLETED, SKIPPED, SNOOZED', () => {
        expect(REMINDER_RESULT.COMPLETED).toBe('completed');
        expect(REMINDER_RESULT.SKIPPED).toBe('skipped');
        expect(REMINDER_RESULT.SNOOZED).toBe('snoozed');
    });
});

describe('WINDOW and NOTIFICATION constants', () => {
    it('should have WINDOW.REMINDER constants', () => {
        expect(WINDOW.REMINDER.TYPE).toBe('popup');
        expect(WINDOW.REMINDER.WIDTH).toBe(520);
        expect(WINDOW.REMINDER.HEIGHT).toBe(620);
        expect(WINDOW.REMINDER.FOCUSED).toBe(true);
    });

    it('should have NOTIFICATION constants', () => {
        expect(NOTIFICATION.ID).toBe('eye-reminder');
        expect(NOTIFICATION.BUTTONS.OPEN).toBe(0);
        expect(NOTIFICATION.BUTTONS.SNOOZE).toBe(1);
    });
});
