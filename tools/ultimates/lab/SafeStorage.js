export class SafeStorage {
  constructor(source) {
    this.values = new Map(Object.keys(source).map((key) => [key, source.getItem(key)]));
  }

  static install() {
    const copy = new SafeStorage(window.localStorage);
    try {
      Object.defineProperty(window, 'localStorage', { configurable: true, value: copy });
    } catch {
      return false;
    }
    return window.localStorage === copy && localStorage === copy;
  }

  getItem(key) {
    return this.values.get(String(key)) ?? null;
  }

  setItem(key, value) {
    this.values.set(String(key), String(value));
  }

  removeItem(key) {
    this.values.delete(String(key));
  }
}
