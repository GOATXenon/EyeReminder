export class ChromeAlarmsMock {
  constructor() {
    this.alarms = new Map();
    this.onAlarm = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(alarm) {
        this.listeners.forEach(fn => fn(alarm));
      }
    };
  }

  create(name, alarmInfo) {
    const scheduledTime = alarmInfo.when || (Date.now() + (alarmInfo.delayInMinutes || 0) * 60000);
    const alarm = {
      name: name || '',
      scheduledTime,
      periodInMinutes: alarmInfo.periodInMinutes
    };
    this.alarms.set(name, alarm);
  }

  get(name, callback) {
    const alarm = this.alarms.get(name);
    if (callback) callback(alarm);
    return Promise.resolve(alarm);
  }

  getAll(callback) {
    const alarms = Array.from(this.alarms.values());
    if (callback) callback(alarms);
    return Promise.resolve(alarms);
  }

  clear(name, callback) {
    const wasCleared = this.alarms.delete(name);
    if (callback) callback(wasCleared);
    return Promise.resolve(wasCleared);
  }

  clearAll(callback) {
    const count = this.alarms.size;
    this.alarms.clear();
    if (callback) callback(count > 0);
    return Promise.resolve(count > 0);
  }
}
