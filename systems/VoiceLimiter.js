import { CONFIG } from '../data/config.js';

export class VoiceLimiter {
  constructor() {
    this.active = [];
  }

  claim(name, recipe, now, duration) {
    const { perSound, total } = CONFIG.audio.voices;
    this.active = this.active.filter((voice) => voice.endsAt > now);
    if (this.active.filter((voice) => voice.name === name).length >= (recipe.voices ?? perSound)) return false;
    if (!recipe.priority && this.active.length >= total) return false;
    this.active.push({ name, endsAt: now + duration });
    return true;
  }
}
