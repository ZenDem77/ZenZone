import { CONFIG } from '../data/config.js';
import { SoundLibrary } from './SoundLibrary.js';

export class AudioSystem {
  constructor(settings) {
    this.volume = settings.volume;
    this.muted = settings.muted;
    this.context = null;
    this.master = null;
    this.library = null;
    this.lastPlayed = new Map();
  }

  unlock() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return;
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.connect(this.context.destination);
      this.library = new SoundLibrary(this.context);
      this.applyVolume();
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  get settings() {
    return { volume: this.volume, muted: this.muted };
  }

  get effectiveVolume() {
    return this.muted ? 0 : this.volume;
  }

  setVolume(volume) {
    this.volume = Math.min(1, Math.max(0, Math.round(volume * 100) / 100));
    this.muted = this.volume === 0;
    this.applyVolume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted && this.volume === 0) this.volume = CONFIG.audio.volumeStep;
    this.applyVolume();
  }

  applyVolume() {
    if (!this.master) return;
    this.master.gain.setTargetAtTime(this.effectiveVolume * CONFIG.audio.maxGain, this.context.currentTime, 0.01);
  }

  play(name) {
    if (!this.context || this.context.state !== 'running' || this.muted || !this.library[name]) return;
    const now = this.context.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < CONFIG.audio.repeatGap) return;
    this.lastPlayed.set(name, now);
    this.library[name](this.master);
  }
}
