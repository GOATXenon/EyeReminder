export class ChromeRuntimeMock {
  constructor() {
    this.lastError = undefined;
    this.onMessage = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(message, sender, sendResponse) {
        let result;
        this.listeners.forEach(fn => {
          result = fn(message, sender, sendResponse);
        });
        return result;
      }
    };
    this.onStartup = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch() {
        this.listeners.forEach(fn => fn());
      }
    };
    this.onInstalled = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(details) {
        this.listeners.forEach(fn => fn(details));
      }
    };
  }

  async getApplicationState() {
    const result = await chromeMock.storage.local.get(null);
    return {
      runtime: result.runtime || { paused: false, nextReminderAt: null, reminderScheduleKind: null },
      settings: result.settings || { remindersEnabled: true, reminderInterval: 20 },
      statistics: result.statistics || { currentDay: new Date().toLocaleDateString("en-CA"), totalReminders: 0, completedBreaksToday: 0, skippedBreaksToday: 0, snoozedBreaksToday: 0 }
    };
  }

  getURL(path) {
    return `chrome-extension://mock-id/${path}`;
  }

  sendMessage(message, callback) {
    // Basic mock: dispatch to own listeners
    this.onMessage.dispatch(message, { id: 'mock-sender' }, (response) => {
      if (callback) callback(response);
    });
  }
}
