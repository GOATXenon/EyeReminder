import { describe, it, expect, beforeEach, vi } from 'vitest';
import { chromeMock } from '../mocks/chromeMock.js';

function makeWindow(id, state) {
    return { id, state };
}

describe('fullscreenManager', () => {
    let initializeFullscreenManager;
    let isFullscreenActive;
    let hasPendingReminder;
    let delayReminderUntilFullscreenEnds;
    let clearPendingReminder;
    let resetFullscreenState;

    beforeEach(async () => {
        vi.resetModules();
        chromeMock.windows.windows.clear();
        chromeMock.windows.nextId = 100;

        const module = await import('../../background/fullscreenManager.js');
        initializeFullscreenManager = module.initializeFullscreenManager;
        isFullscreenActive = module.isFullscreenActive;
        hasPendingReminder = module.hasPendingReminder;
        delayReminderUntilFullscreenEnds = module.delayReminderUntilFullscreenEnds;
        clearPendingReminder = module.clearPendingReminder;
        resetFullscreenState = module.resetFullscreenState;
    });

    describe('initializeFullscreenManager', () => {
        it('should register bounds listener and detect existing fullscreen window', async () => {
            chromeMock.windows.windows.set(1, makeWindow(1, 'fullscreen'));
            chromeMock.windows.windows.set(2, makeWindow(2, 'normal'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled: async () => true,
                openReminder: vi.fn().mockResolvedValue(undefined),
            });

            expect(isFullscreenActive()).toBe(true);
            expect(chromeMock.windows.onBoundsChanged.listeners.length).toBe(1);
        });

        it('should not be active when no fullscreen window exists', async () => {
            chromeMock.windows.windows.set(1, makeWindow(1, 'normal'));

            await initializeFullscreenManager({
                pauseFullscreenEnabled: async () => true,
                openReminder: vi.fn().mockResolvedValue(undefined),
            });

            expect(isFullscreenActive()).toBe(false);
        });

        it('should register listener only once across multiple initializations', async () => {
            await initializeFullscreenManager({ pauseFullscreenEnabled: async () => true, openReminder: vi.fn().mockResolvedValue(undefined) });
            await initializeFullscreenManager({ pauseFullscreenEnabled: async () => true, openReminder: vi.fn().mockResolvedValue(undefined) });

            expect(chromeMock.windows.onBoundsChanged.listeners.length).toBe(1);
        });
    });

    describe('onBoundsChanged listener behavior', () => {
        let openReminderHandler;

        async function setup(pauseEnabled = true) {
            openReminderHandler = vi.fn().mockResolvedValue(undefined);
            await initializeFullscreenManager({
                pauseFullscreenEnabled: async () => pauseEnabled,
                openReminder: openReminderHandler
            });
        }

        async function dispatchBounds(window) {
            const listener = chromeMock.windows.onBoundsChanged.listeners[0];
            await listener(window);
        }

        beforeEach(() => {
            openReminderHandler = vi.fn().mockResolvedValue(undefined);
        });

        it('should do nothing when pauseFullscreen is disabled', async () => {
            await setup(false);
            await dispatchBounds(makeWindow(1, 'fullscreen'));

            expect(isFullscreenActive()).toBe(false);
            expect(openReminderHandler).not.toHaveBeenCalled();
        });

        it('should track fullscreen window on entry', async () => {
            await setup(true);
            await dispatchBounds(makeWindow(1, 'fullscreen'));

            expect(isFullscreenActive()).toBe(true);
        });

        it('should clear fullscreen state on exit', async () => {
            await setup(true);
            await dispatchBounds(makeWindow(1, 'fullscreen'));
            await dispatchBounds(makeWindow(1, 'normal'));

            expect(isFullscreenActive()).toBe(false);
        });

        it('should open pending reminder after fullscreen exit', async () => {
            await setup(true);
            await dispatchBounds(makeWindow(1, 'fullscreen'));

            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);

            await dispatchBounds(makeWindow(1, 'normal'));

            expect(hasPendingReminder()).toBe(false);
            expect(openReminderHandler).toHaveBeenCalledTimes(1);
        });

        it('should NOT open pending reminder when a different window exits fullscreen', async () => {
            await setup(true);
            await dispatchBounds(makeWindow(1, 'fullscreen'));

            delayReminderUntilFullscreenEnds();

            // Window 2 is not tracked as the fullscreen window
            await dispatchBounds(makeWindow(2, 'normal'));

            expect(hasPendingReminder()).toBe(true);
            expect(openReminderHandler).not.toHaveBeenCalled();
        });

        it('should not open reminder on exit when no pending reminder', async () => {
            await setup(true);
            await dispatchBounds(makeWindow(1, 'fullscreen'));

            await dispatchBounds(makeWindow(1, 'normal'));

            expect(openReminderHandler).not.toHaveBeenCalled();
        });
    });

    describe('pending reminder flag operations', () => {
        it('delayReminderUntilFullscreenEnds should set flag', () => {
            expect(hasPendingReminder()).toBe(false);
            delayReminderUntilFullscreenEnds();
            expect(hasPendingReminder()).toBe(true);
        });

        it('clearPendingReminder should clear flag', async () => {
            const module = await import('../../background/fullscreenManager.js');
            module.delayReminderUntilFullscreenEnds();
            module.clearPendingReminder();
            expect(module.hasPendingReminder()).toBe(false);
        });

        it('resetFullscreenState should clear both fullscreen tracking and pending flag', async () => {
            const module = await import('../../background/fullscreenManager.js');
            module.delayReminderUntilFullscreenEnds();
            module.resetFullscreenState();
            expect(module.hasPendingReminder()).toBe(false);
            expect(module.isFullscreenActive()).toBe(false);
        });
    });
});