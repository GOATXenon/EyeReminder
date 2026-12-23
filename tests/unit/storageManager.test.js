import { describe, it, expect, beforeEach, vi } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';
import { DEFAULT_STORAGE } from '../../background/constants.js';
import { initializeStorage } from '../../background/storageManager.js';

global.chrome = chromeMock;

describe('storageManager', () => {
    beforeEach(() => {
        chromeMock.storage.data = {};
    });

    describe('initializeStorage', () => {
        it('should create default storage when empty', async () => {
            const result = await initializeStorage();

            expect(result).toHaveProperty('version', 1);
            expect(result).toHaveProperty('settings', expect.any(Object));
            expect(result).toHaveProperty('statistics', expect.any(Object));
            expect(result).toHaveProperty('runtime', expect.any(Object));

            // Should have today's date and daily counters
            const today = new Date().toLocaleDateString("en-CA");
            expect(result.statistics.currentDay).toBe(today);
            expect(result.statistics.remindersToday).toBe(0);
            expect(result.statistics.completedBreaksToday).toBe(0);
            expect(result.statistics.skippedBreaksToday).toBe(0);
            expect(result.statistics.snoozedBreaksToday).toBe(0);
            expect(result.statistics.totalReminders).toBe(0);
            expect(result.statistics.totalCompletedBreaks).toBe(0);
            expect(result.statistics.totalSkippedBreaks).toBe(0);
            expect(result.statistics.totalSnoozedBreaks).toBe(0);
        });

        it('should merge existing storage with defaults', async () => {
            const existing = {
                settings: { reminderInterval: 30 },
                statistics: { totalReminders: 5 },
                runtime: { paused: true }
            };
            chromeMock.storage.data = { ...existing };

            const result = await initializeStorage();

            expect(result.settings.reminderInterval).toBe(30);
            expect(result.statistics.totalReminders).toBe(5);
            expect(result.runtime.paused).toBe(true);
            // Should still have defaults for missing keys
            expect(result.settings.remindersEnabled).toBe(true);
            const today = new Date().toLocaleDateString("en-CA");
            expect(result.statistics.currentDay).toBe(today);
        });

        it('should deeply merge nested objects', async () => {
            const existing = {
                settings: {
                    reminderInterval: 45,
                    theme: 'dark'
                }
            };
            chromeMock.storage.data = { ...existing };

            const result = await initializeStorage();

            expect(result.settings.reminderInterval).toBe(45);
            expect(result.settings.theme).toBe('dark');
            expect(result.settings.enableSounds).toBe(true); // default preserved
            expect(result.settings.autoStart).toBe(false); // default preserved
        });
    });
});