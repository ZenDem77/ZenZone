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
    this.samples = new Map();
    this.loops = new Map();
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
      this.loadSamples();
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  loadSamples() {
    for (const [name, path] of Object.entries(CONFIG.audio.samples)) {
      fetch(path)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(path))))
        .then((data) => this.context.decodeAudioData(data))
        .then((buffer) => this.samples.set(name, buffer))
        .catch(() => {});
    }
  }

  playSample(buffer) {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.master);
    source.start();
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

  startLoop(name, duration) {
    this.stopLoop(name);
    if (!this.context || this.context.state !== 'running' || this.muted || !this.library[name]) return;
    this.loops.set(name, this.library[name](this.master, duration));
  }

  stopLoop(name) {
    const stop = this.loops.get(name);
    if (!stop) return;
    this.loops.delete(name);
    stop();
  }

  play(name) {
    if (!this.context || this.context.state !== 'running' || this.muted) return;
    if (!this.samples.has(name) && !this.library[name]) return;
    const now = this.context.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < CONFIG.audio.repeatGap) return;
    this.lastPlayed.set(name, now);
    if (this.samples.has(name)) this.playSample(this.samples.get(name));
    else this.library[name](this.master);
  }
}
