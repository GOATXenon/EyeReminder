export class ChromeWindowsMock {
  constructor() {
    this.windows = new Map();
    this.nextId = 100;
    this.onRemoved = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(windowId) {
        return Promise.all(this.listeners.map(fn => fn(windowId)));
      }
    };
    this.onFocusChanged = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(windowId) {
        return Promise.all(this.listeners.map(fn => fn(windowId)));
      }
    };
    this.onBoundsChanged = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(window) {
        return Promise.all(this.listeners.map(fn => fn(window)));
      }
    };
  }

  create(createData, callback) {
    const id = this.nextId++;
    const window = {
      id,
      focused: createData.focused !== undefined ? createData.focused : true,
      type: createData.type || 'normal',
      state: createData.state || 'normal',
      width: createData.width,
      height: createData.height,
      top: createData.top,
      left: createData.left
    };
    this.windows.set(id, window);
    if (callback) callback(window);
    return Promise.resolve(window);
  }

  get(windowId, getInfo, callback) {
    if (typeof getInfo === 'function') {
      callback = getInfo;
      getInfo = {};
    }
    const window = this.windows.get(windowId);
    if (!window) {
      const error = { message: 'Window not found' };
      global.chrome.runtime.lastError = error;
      if (callback) callback(undefined);
      return Promise.reject(error);
    }
    global.chrome.runtime.lastError = undefined;
    if (callback) callback(window);
    return Promise.resolve(window);
  }

  update(windowId, updateInfo, callback) {
    const window = this.windows.get(windowId);
    if (window) {
      Object.assign(window, updateInfo);
      if (callback) callback(window);
      return Promise.resolve(window);
    }
    if (callback) callback(undefined);
    return Promise.reject('Window not found');
  }

  remove(windowId, callback) {
    const deleted = this.windows.delete(windowId);
    if (deleted) {
      this.onRemoved.dispatch(windowId);
    }
    if (callback) callback();
    return Promise.resolve();
  }

  getAll(getInfo, callback) {
    if (typeof getInfo === 'function') {
      callback = getInfo;
      getInfo = {};
    }
    const windows = Array.from(this.windows.values());
    if (callback) callback(windows);
    return Promise.resolve(windows);
  }
}
