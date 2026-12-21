import { CONFIG } from '../data/config.js';
import { SoundLibrary } from './SoundLibrary.js';

export class AudioSystem {
  constructor(settings) {
    this.volume = settings.volume;
    this.muted = settings.muted;
    this.context = null;
    this.master = null;
    this.bus = null;
    this.library = null;
    this.lastPlayed = new Map();
    this.samples = new Map();
    this.sampleTurns = new Map();
    this.loops = new Map();
  }

  unlock() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return;
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.connect(this.context.destination);
      this.bus = this.context.createGain();
      this.bus.connect(this.master);
      this.library = new SoundLibrary(this.context);
      this.applyVolume();
      this.loadSamples();
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  loadSamples() {
    for (const [name, paths] of Object.entries(CONFIG.audio.samples)) {
      Promise.all([paths].flat().map((path) => this.loadSample(path)))
        .then((buffers) => buffers.filter(Boolean))
        .then((buffers) => {
          if (buffers.length) this.samples.set(name, buffers);
        });
    }
  }

  loadSample(path) {
    return fetch(path)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(path))))
      .then((data) => this.context.decodeAudioData(data))
      .catch(() => null);
  }

  nextSample(name) {
    const buffers = this.samples.get(name);
    const turn = this.sampleTurns.get(name) ?? 0;
    this.sampleTurns.set(name, (turn + 1) % buffers.length);
    return buffers[turn % buffers.length];
  }

  playSample(buffer) {
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(this.bus);
    source.start();
    return { source, gain };
  }

  startSample(name) {
    this.stopLoop(name);
    if (!this.context || this.context.state !== 'running' || this.muted || !this.samples.has(name)) return;
    const { source, gain } = this.playSample(this.nextSample(name));
    const stop = () => {
      const now = this.context.currentTime;
      const fade = CONFIG.audio.sampleStopFade;
      gain.gain.setTargetAtTime(0, now, fade / 3);
      source.stop(now + fade);
    };
    this.loops.set(name, stop);
    source.onended = () => {
      if (this.loops.get(name) === stop) this.loops.delete(name);
    };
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
    this.loops.set(name, this.library[name](this.bus, duration));
  }

  stopLoop(name) {
    const stop = this.loops.get(name);
    if (!stop) return;
    this.loops.delete(name);
    stop();
  }

  duck(level, duration) {
    if (!this.bus) return;
    const now = this.context.currentTime;
    const { gain } = this.bus;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(level, now + duration);
  }

  play(name, { ui = false } = {}) {
    if (!this.context || this.context.state !== 'running' || this.muted) return;
    if (!this.samples.has(name) && !this.library[name]) return;
    const now = this.context.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < CONFIG.audio.repeatGap) return;
    this.lastPlayed.set(name, now);
    if (this.samples.has(name)) this.playSample(this.nextSample(name));
    else this.library[name](ui ? this.master : this.bus);
  }
}
