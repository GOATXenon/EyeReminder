import { describe, it, expect, beforeEach } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';
import { STORAGE_KEYS } from '../../shared/uiConstants.js';
import { initializeStorage } from '../../background/storageManager.js';

describe('Storage Compatibility Tests', () => {
    beforeEach(() => {
        chromeMock.storage.data = {};
        chromeMock.storage.onChanged.listeners = [];
    });

    describe('initializeStorage', () => {
        it('should create default storage when empty', async () => {
            const result = await initializeStorage();

            expect(result).toHaveProperty('version', 1);
            expect(result).toHaveProperty('settings', expect.any(Object));
            expect(result).toHaveProperty('statistics', expect.any(Object));
            expect(result).toHaveProperty('runtime', expect.any(Object));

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

        it('should persist defaults to chrome.storage.local under compatibility keys', async () => {
            await initializeStorage();

            expect(chromeMock.storage.data).toHaveProperty(STORAGE_KEYS.SETTINGS);
            expect(chromeMock.storage.data).toHaveProperty(STORAGE_KEYS.RUNTIME);
            expect(chromeMock.storage.data).toHaveProperty(STORAGE_KEYS.STATISTICS);
            expect(chromeMock.storage.data).toHaveProperty('version', 1);
        });
    });

    describe('existing storage keys remain readable', () => {
        it('should preserve top-level keys previously written', async () => {
            chromeMock.storage.data = {
                [STORAGE_KEYS.SETTINGS]: { remindersEnabled: false, reminderInterval: 45 },
                [STORAGE_KEYS.RUNTIME]: { paused: true, nextReminderAt: 12345, reminderScheduleKind: 'delayed' },
                [STORAGE_KEYS.STATISTICS]: { currentDay: '2026-12-22', totalReminders: 7 }
            };

            const stored = await chromeMock.storage.local.get([
                STORAGE_KEYS.SETTINGS,
                STORAGE_KEYS.RUNTIME,
                STORAGE_KEYS.STATISTICS
            ]);

            expect(stored[STORAGE_KEYS.SETTINGS].remindersEnabled).toBe(false);
            expect(stored[STORAGE_KEYS.SETTINGS].reminderInterval).toBe(45);
            expect(stored[STORAGE_KEYS.RUNTIME].paused).toBe(true);
            expect(stored[STORAGE_KEYS.RUNTIME].reminderScheduleKind).toBe('delayed');
            expect(stored[STORAGE_KEYS.STATISTICS].totalReminders).toBe(7);
        });

        it('should support string, array, and object forms of storage.local.get', async () => {
            chromeMock.storage.data = {
                settings: { remindersEnabled: true },
                runtime: { paused: false }
            };

            const byString = await chromeMock.storage.local.get('settings');
            expect(byString.settings).toEqual({ remindersEnabled: true });

            const byArray = await chromeMock.storage.local.get(['settings', 'runtime']);
            expect(byArray.settings).toBeDefined();
            expect(byArray.runtime).toBeDefined();

            const byObject = await chromeMock.storage.local.get({
                settings: null,
                missing: 'fallback'
            });
            expect(byObject.settings).toEqual({ remindersEnabled: true });
            expect(byObject.missing).toBe('fallback');
        });

        it('should notify storage.onChanged listeners on set', async () => {
            const calls = [];
            const spy = (changes) => calls.push(changes);
            chromeMock.storage.onChanged.addListener(spy);

            await chromeMock.storage.local.set({ settings: { remindersEnabled: true } });

            expect(calls.length).toBe(1);
            expect(calls[0].settings).toBeDefined();
            expect(calls[0].settings.newValue).toEqual({ remindersEnabled: true });
        });
    });
});
