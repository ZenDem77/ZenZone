export class SimEvents {
  constructor() {
    this.listeners = new Set();
  }

  listen(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(type, data = {}) {
    this.listeners.forEach((listener) => listener(type, data));
  }

  sound(name) {
    this.emit('sound', { name });
  }
}
