import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';
import { initializeStatisticsManager, getStatistics, recordReminder, recordCompleted, recordSkipped, recordSnoozed } from '../../background/statisticsManager.js';

global.chrome = chromeMock;

function todayKey() {
    return new Date().toLocaleDateString("en-CA");
}

// A UTC+06:00 local time whose UTC calendar date is the previous day.
// Local: 2026-12-23 02:00 (+06:00) -> UTC: 2026-12-22 20:00.
const LOCAL_MIDNIGHT_PLUS_2H_UTC6 = new Date('2026-12-23T02:00:00+06:00');

function seedStatistics(overrides = {}) {
    const statistics = {
        currentDay: todayKey(),
        remindersToday: 0,
        completedBreaksToday: 0,
        skippedBreaksToday: 0,
        snoozedBreaksToday: 0,
        totalReminders: 0,
        totalCompletedBreaks: 0,
        totalSkippedBreaks: 0,
        totalSnoozedBreaks: 0,
        completedBreaks: 0,
        skippedBreaks: 0,
        snoozedBreaks: 0,
        totalBreakSeconds: 0,
        lastReminder: null,
        history: {}
    };
    chromeMock.storage.data.statistics = { ...statistics, ...overrides };
    return chromeMock.storage.data.statistics;
}

describe('statisticsManager', () => {
    beforeEach(() => {
        chromeMock.storage.data = {};
    });

    describe('initializeStatisticsManager', () => {
        it('should be a no-op', () => {
            expect(() => initializeStatisticsManager()).not.toThrow();
        });
    });

    describe('getStatistics', () => {
        it('should return seeded statistics unchanged when currentDay is today', async () => {
            seedStatistics({ totalReminders: 7, remindersToday: 2 });

            const stats = await getStatistics();

            expect(stats.totalReminders).toBe(7);
            expect(stats.remindersToday).toBe(2);
        });

        it('should reset daily counters when currentDay is stale', async () => {
            seedStatistics({
                currentDay: '2020-01-01',
                remindersToday: 5,
                completedBreaksToday: 4,
                skippedBreaksToday: 1,
                snoozedBreaksToday: 3,
                totalReminders: 99
            });

            const stats = await getStatistics();

            expect(stats.currentDay).toBe(todayKey());
            expect(stats.remindersToday).toBe(0);
            expect(stats.completedBreaksToday).toBe(0);
            expect(stats.skippedBreaksToday).toBe(0);
            expect(stats.snoozedBreaksToday).toBe(0);
            // Lifetime counters are not reset
            expect(stats.totalReminders).toBe(99);
            // Reset should be persisted
            expect(chromeMock.storage.data.statistics.currentDay).toBe(todayKey());
        });

        it('should return undefined when no statistics exist', async () => {
            const stats = await getStatistics();
            expect(stats).toBeUndefined();
        });

        it('should reset daily counters when the local calendar day differs from the stored currentDay, even if UTC date is unchanged', async () => {
            // Timezone bug regression: previously the day key came from
            // UTC (toISOString), so in UTC+ timezones the daily reset
            // happened up to N hours after local midnight (and in UTC-
            // timezones hours before it). Pin an instant where the local
            // date and the UTC date differ.
            vi.useFakeTimers();
            vi.setSystemTime(new Date('2026-12-23T02:00:00+06:00')); // local 2026-12-23, UTC 2026-12-22
            try {
                // Stored currentDay is yesterday's LOCAL date
                seedStatistics({
                    currentDay: '2026-12-22',
                    remindersToday: 4,
                    completedBreaksToday: 2,
                    totalReminders: 40
                });

                const stats = await getStatistics();

                // After local midnight the daily counters must reset...
                expect(stats.currentDay).toBe('2026-12-23');
                expect(stats.remindersToday).toBe(0);
                expect(stats.completedBreaksToday).toBe(0);
                // ...while the UTC date at this instant is still 2026-12-22.
                // The old implementation returned '2026-12-22' here and
                // kept the stale counters for six more hours.
                expect(new Date().toISOString().split('T')[0]).toBe('2026-12-22');
                expect(stats.totalReminders).toBe(40);
            } finally {
                vi.useRealTimers();
            }
        });
    });

    describe('recordReminder', () => {
        it('should increment remindersToday and totalReminders', async () => {
            seedStatistics({ remindersToday: 2, totalReminders: 10 });

            await recordReminder();

            const stats = chromeMock.storage.data.statistics;
            expect(stats.remindersToday).toBe(3);
            expect(stats.totalReminders).toBe(11);
        });
    });

    describe('recordCompleted', () => {
        it('should increment completed counters and set lastCompletedBreak', async () => {
            seedStatistics({ completedBreaksToday: 1, totalCompletedBreaks: 5 });

            const before = Date.now();
            await recordCompleted();
            const after = Date.now();

            const stats = chromeMock.storage.data.statistics;
            expect(stats.completedBreaksToday).toBe(2);
            expect(stats.totalCompletedBreaks).toBe(6);
            expect(stats.lastCompletedBreak).toBeGreaterThanOrEqual(before);
            expect(stats.lastCompletedBreak).toBeLessThanOrEqual(after);
        });
    });

    describe('recordSkipped', () => {
        it('should increment skipped counters', async () => {
            seedStatistics({ skippedBreaksToday: 0, totalSkippedBreaks: 0 });
            await recordSkipped();
            const stats = chromeMock.storage.data.statistics;
            expect(stats.skippedBreaksToday).toBe(1);
            expect(stats.totalSkippedBreaks).toBe(1);
        });
    });

    describe('recordSnoozed', () => {
        it('should increment snoozed counters', async () => {
            seedStatistics({ snoozedBreaksToday: 0, totalSnoozedBreaks: 0 });
            await recordSnoozed();
            const stats = chromeMock.storage.data.statistics;
            expect(stats.snoozedBreaksToday).toBe(1);
            expect(stats.totalSnoozedBreaks).toBe(1);
        });
    });
});