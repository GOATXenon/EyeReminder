import { vi } from 'vitest';
import { chromeMock } from './mocks/chromeMock.js';

// Global setup for tests
global.chrome = chromeMock;

// Mock audio because happy-dom/node won't have it
global.Audio = class {
  constructor() {
    this.currentTime = 0;
    this.duration = 1;
    this.paused = true;
  }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
  addEventListener() {}
  removeEventListener() {}
};

beforeEach(() => {
  chromeMock.reset();
  vi.useRealTimers();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
