import { CONFIG } from '../data/config.js';

export class MusicVolume {
  constructor(level, onChange) {
    this.level = level;
    this.onChange = onChange;
  }

  get muted() {
    return this.level === 0;
  }

  get effectiveVolume() {
    return this.level;
  }

  setVolume(level) {
    this.level = Math.min(1, Math.max(0, Math.round(level * 100) / 100));
    this.onChange();
  }

  toggleMute() {
    this.setVolume(this.muted ? CONFIG.audio.defaultMusic : 0);
  }
}
