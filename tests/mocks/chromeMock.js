import { ChromeStorageMock } from './chromeStorageMock.js';
import { ChromeAlarmsMock } from './chromeAlarmsMock.js';
import { ChromeWindowsMock } from './chromeWindowsMock.js';
import { ChromeRuntimeMock } from './chromeRuntimeMock.js';
import { ChromeNotificationsMock } from './chromeNotificationsMock.js';

export class ChromeMock {
  constructor() {
    this.storage = new ChromeStorageMock();
    this.alarms = new ChromeAlarmsMock();
    this.windows = new ChromeWindowsMock();
    this.runtime = new ChromeRuntimeMock();
    this.notifications = new ChromeNotificationsMock();
  }

  reset() {
    // Partially reset mocks - keeping storage and windows for persistent testing
    // but clearing listeners to avoid test leak
    this.storage.onChanged.listeners = [];
    this.alarms.onAlarm.listeners = [];
    this.windows.onRemoved.listeners = [];
    this.windows.onFocusChanged.listeners = [];
    this.windows.onBoundsChanged.listeners = [];
    this.notifications.onClicked.listeners = [];
    this.notifications.onButtonClicked.listeners = [];
    this.runtime.lastError = undefined;
  }
}

export const chromeMock = new ChromeMock();
global.chrome = chromeMock;
