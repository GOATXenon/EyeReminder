import { describe, it, expect, beforeEach, vi } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';
import { MESSAGE_TYPES } from '../../shared/messages.js';

describe('Message Compatibility Tests', () => {
    beforeEach(() => {
        chromeMock.storage.data = {};
        chromeMock.storage.onChanged.listeners = [];
        chromeMock.runtime.onMessage.listeners = [];
    });

    describe('MESSAGE_TYPES constants', () => {
        it('should have all expected message type values', () => {
            const expectedTypes = [
                'GET_APP_STATE',
                'OPEN_REMINDER',
                'SKIP_NEXT_REMINDER',
                'SET_REMINDERS_ENABLED',
                'SETTINGS_UPDATED',
                'COMPLETE_BREAK',
                'SNOOZE_5_MINUTES',
                'SNOOZE_10_MINUTES',
                'SKIP_CURRENT_REMINDER',
                'REMINDER_READY',
                'REMINDER_FINISHED',
                'REMINDER_SKIPPED',
                'REMINDER_SNOOZED',
                'FULLSCREEN_ENTERED',
                'FULLSCREEN_EXITED',
                'SHOW_REMINDER_NOTIFICATION',
                'OPEN_REMINDER_FROM_NOTIFICATION',
                'SNOOZE_FROM_NOTIFICATION',
                'NOTIFICATION_CLICKED',
                'NOTIFICATION_BUTTON_CLICKED'
            ];

            expectedTypes.forEach(type => {
                expect(MESSAGE_TYPES[type]).toBeDefined();
                expect(typeof MESSAGE_TYPES[type]).toBe('string');
            });
        });

        it('should have unique message type values', () => {
            const values = Object.values(MESSAGE_TYPES);
            const unique = new Set(values);
            expect(values.length).toBe(unique.size);
        });
    });

    describe('MESSAGE_TYPES enum structure', () => {
        it('should have GET_APP_STATE type', () => {
            expect(MESSAGE_TYPES.GET_APP_STATE).toBe('GET_APP_STATE');
        });

        it('should have SET_REMINDERS_ENABLED type', () => {
            expect(MESSAGE_TYPES.SET_REMINDERS_ENABLED).toBe('SET_REMINDERS_ENABLED');
        });

        it('should have SETTINGS_UPDATED type', () => {
            expect(MESSAGE_TYPES.SETTINGS_UPDATED).toBe('SETTINGS_UPDATED');
        });
    });
});
