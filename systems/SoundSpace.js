import { CONFIG } from '../data/config.js';

export class SoundSpace {
  constructor() {
    this.listener = null;
  }

  get settings() {
    return CONFIG.audio.space;
  }

  listen(point) {
    this.listener = point ? { x: point.x, y: point.y } : null;
  }

  pan(at) {
    if (!at || !this.listener) return 0;
    const { panWidth, maxPan } = this.settings;
    return Math.max(-maxPan, Math.min(maxPan, (at.x - this.listener.x) / panWidth));
  }

  place(at, floor = 0) {
    if (!at || !this.listener) return { gain: 1, pan: 0 };
    const { near, far } = this.settings;
    const distance = Math.hypot(at.x - this.listener.x, at.y - this.listener.y);
    const closeness = Math.max(0, Math.min(1, (far - distance) / (far - near)));
    return { gain: Math.max(floor, closeness ** 2), pan: this.pan(at) };
  }
}
