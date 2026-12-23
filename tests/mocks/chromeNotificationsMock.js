export class ChromeNotificationsMock {
  constructor() {
    this.notifications = new Map();
    this.onClicked = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(notificationId) {
        return Promise.all(this.listeners.map(fn => fn(notificationId)));
      }
    };
    this.onButtonClicked = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(notificationId, buttonIndex) {
        return Promise.all(this.listeners.map(fn => fn(notificationId, buttonIndex)));
      }
    };
  }

  create(id, options, callback) {
    const notificationId = id || `notification-${Math.random()}`;
    this.notifications.set(notificationId, { id: notificationId, ...options });
    if (callback) callback(notificationId);
    return Promise.resolve(notificationId);
  }

  clear(id, callback) {
    const cleared = this.notifications.delete(id);
    if (callback) callback(cleared);
    return Promise.resolve(cleared);
  }
}
