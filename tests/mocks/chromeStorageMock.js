// Delivers a callback-style storage error the way Chrome does: set
// runtime.lastError rather than passing data. Uses the globally installed
// mock to avoid a circular import with chromeMock.js.
const reportCallbackError = (error) => {
  if (global.chrome && global.chrome.runtime) {
    global.chrome.runtime.lastError = error;
  }
};

export class ChromeStorageMock {
  constructor() {
    this.data = {};
    // One-shot failure injection per operation. All null by default so
    // existing tests see normal Chrome behavior; individual tests opt in
    // explicitly via failNext() and opt out via clearFailures().
    this.pendingFailure = { get: null, set: null, remove: null, clear: null };
    this.onChanged = {
      listeners: [],
      addListener(fn) { this.listeners.push(fn); },
      removeListener(fn) { this.listeners = this.listeners.filter(l => l !== fn); },
      dispatch(changes) {
        this.listeners.forEach(fn => fn(changes, 'local'));
      }
    };

    // Queues a rejection for the next call of the named operation.
    // One-shot: only the single next call fails, then normal behavior resumes.
    // If a callback is passed to the failing call, Chrome delivers the error
    // via runtime.lastError; the Promise form rejects instead. Both are
    // supported here so callers of either style observe the failure.
    this.failNext = (operation, error = new Error('Storage operation failed')) => {
      if (!(operation in this.pendingFailure)) {
        throw new Error(`Unknown storage operation: ${operation}`);
      }
      this.pendingFailure[operation] = error;
    };

    // Clears all queued failures. Called from test cleanup to guarantee
    // no failure configuration leaks into other tests.
    this.clearFailures = () => {
      this.pendingFailure = { get: null, set: null, remove: null, clear: null };
    };

    const consumeFailure = (operation) => {
      const error = this.pendingFailure[operation];
      this.pendingFailure[operation] = null;
      return error;
    };

    this.local = {
      get: (keys, callback) => {
        const failure = consumeFailure('get');
        if (failure) {
          if (callback) {
            // Callback form: Chrome does not invoke the callback with data on
            // error; it sets runtime.lastError instead. Deliver failure via
            // lastError and resolve with undefined (caller checks lastError).
            reportCallbackError(failure);
            callback(undefined);
            return Promise.resolve(undefined);
          }
          return Promise.reject(failure);
        }
        let result = {};
        if (keys === null || keys === undefined) {
          result = { ...this.data };
        } else if (typeof keys === 'string') {
          result[keys] = this.data[keys];
        } else if (Array.isArray(keys)) {
          keys.forEach(k => result[k] = this.data[k]);
        } else if (typeof keys === 'object') {
          Object.keys(keys).forEach(k => result[k] = this.data[k] !== undefined ? this.data[k] : keys[k]);
        }

        if (callback) {
          callback(result);
        }
        return Promise.resolve(result);
      },
      set: (items, callback) => {
        const failure = consumeFailure('set');
        if (failure) {
          if (callback) {
            reportCallbackError(failure);
            callback();
            return Promise.resolve();
          }
          return Promise.reject(failure);
        }
        const changes = {};
        Object.keys(items).forEach(key => {
          changes[key] = { oldValue: this.data[key], newValue: items[key] };
          this.data[key] = items[key];
        });
        if (Object.keys(changes).length > 0) {
          this.onChanged.dispatch(changes);
        }
        if (callback) {
          callback();
        }
        return Promise.resolve();
      },
      remove: (keys, callback) => {
        const failure = consumeFailure('remove');
        if (failure) {
          if (callback) {
            reportCallbackError(failure);
            callback();
            return Promise.resolve();
          }
          return Promise.reject(failure);
        }
        const keysToRemove = Array.isArray(keys) ? keys : [keys];
        const changes = {};
        keysToRemove.forEach(key => {
          changes[key] = { oldValue: this.data[key], newValue: undefined };
          delete this.data[key];
        });
        this.onChanged.dispatch(changes);
        if (callback) callback();
        return Promise.resolve();
      },
      clear: (callback) => {
        const failure = consumeFailure('clear');
        if (failure) {
          if (callback) {
            reportCallbackError(failure);
            callback();
            return Promise.resolve();
          }
          return Promise.reject(failure);
        }
        const changes = {};
        Object.keys(this.data).forEach(key => {
          changes[key] = { oldValue: this.data[key], newValue: undefined };
        });
        this.data = {};
        this.onChanged.dispatch(changes);
        if (callback) callback();
        return Promise.resolve();
      }
    };
  }
}
