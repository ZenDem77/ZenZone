import { CONFIG } from '../data/config.js';
import { SOUNDS, LOOPS } from '../data/sounds.js';
import { CLIPS } from '../data/clips.js';
import { RECORDINGS, LOOP_RECORDINGS } from '../data/recordings.js';
import { ClipBank } from './ClipBank.js';
import { SONG_RULES, SONG_VOICES } from '../data/song.js';
import { MusicVolume } from './MusicVolume.js';
import { SoundLibrary } from './SoundLibrary.js';
import { SoundSpace } from './SoundSpace.js';
import { VoiceLimiter } from './VoiceLimiter.js';

export class AudioSystem {
  constructor(settings) {
    this.volume = settings.volume;
    this.muted = settings.muted;
    this.music = new MusicVolume(settings.musicVolume ?? CONFIG.audio.defaultMusic, () => this.applyMusic());
    this.context = null;
    this.master = null;
    this.buses = null;
    this.reverbs = null;
    this.library = null;
    this.space = new SoundSpace();
    this.voices = new VoiceLimiter();
    this.lastPlayed = new Map();
    this.lastUiAt = -Infinity;
    this.samples = new Map();
    this.sampleTurns = new Map();
    this.clips = null;
    this.loops = new Map();
    this.beds = new Map();
    this.away = false;
  }

  get canPlay() {
    return this.context?.state === 'running' && !this.muted;
  }

  unlock() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return;
      this.connect(new AudioContextClass());
      this.loadSamples();
      this.clips = new ClipBank(CLIPS, (path) => this.loadSample(path));
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  connect(context) {
    this.context = context;
    this.library = new SoundLibrary(context);
    this.master = context.createGain();
    this.master.gain.value = this.outputLevel;
    const limiter = this.library.createLimiter();
    this.master.connect(limiter.input);
    limiter.output.connect(context.destination);
    const { game, stage, ui, ambience, music } = CONFIG.audio.buses;
    const clear = this.createBus(game, this.master);
    this.buses = { game: this.createSoftener(clear), clear, stage: this.createBus(stage, this.master), ui: this.createBus(ui, this.master) };
    this.buses.ambience = this.createBus(ambience, this.buses.game);
    this.buses.music = this.createBus(music * this.music.level, this.master);
    this.reverbs = { game: this.createSend(this.buses.game), ui: this.createSend(this.buses.ui), music: this.createSend(this.buses.music) };
    this.reverbs.ambience = this.reverbs.game;
    this.reverbs.clear = this.reverbs.ui;
    this.reverbs.stage = this.reverbs.ui;
  }

  createSoftener(output) {
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.context.sampleRate / 2;
    filter.connect(output);
    return filter;
  }

  muffle(duration) {
    if (!this.buses) return;
    const { frequency, close, open } = CONFIG.audio.muffle;
    const now = this.context.currentTime;
    const param = this.buses.game.frequency;
    param.cancelScheduledValues(now);
    param.setValueAtTime(frequency, now + close);
    param.setValueAtTime(frequency, now + close + duration);
    param.exponentialRampToValueAtTime(this.context.sampleRate / 2, now + close + duration + open);
  }

  stepBack(away) {
    if (away === this.away) return;
    this.away = away;
    if (!this.buses) return;
    const { frequency, level, time } = CONFIG.audio.away;
    const now = this.context.currentTime;
    const filter = this.buses.game.frequency;
    const { gain } = this.buses.clear;
    filter.cancelScheduledValues(now);
    gain.cancelScheduledValues(now);
    filter.setTargetAtTime(away ? frequency : this.context.sampleRate / 2, now, time);
    gain.setTargetAtTime(CONFIG.audio.buses.game * (away ? level : 1), now, time);
  }

  busOf({ bus = 'game', near = false }) {
    return this.away && near ? 'stage' : bus;
  }

  createBus(level, output) {
    const bus = this.context.createGain();
    bus.gain.value = level;
    bus.connect(output);
    return bus;
  }

  createSend(bus) {
    const reverb = this.library.createReverb();
    reverb.output.connect(bus);
    return reverb.input;
  }

  sleep() {
    this.context?.suspend();
  }

  wake() {
    this.context?.resume();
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
    gain.connect(this.buses.game);
    source.start();
    return { source, gain };
  }

  startSample(name) {
    this.stopLoop(name);
    if (!this.canPlay || !this.samples.has(name)) return;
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
    return { volume: this.volume, muted: this.muted, musicVolume: this.music.level };
  }

  get step() {
    return CONFIG.audio.volumeStep;
  }

  get effectiveVolume() {
    return this.muted ? 0 : this.volume;
  }

  get outputLevel() {
    return this.effectiveVolume * CONFIG.audio.maxGain;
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
    this.master.gain.setTargetAtTime(this.outputLevel, this.context.currentTime, 0.01);
  }

  applyMusic() {
    if (!this.buses) return;
    this.buses.music.gain.setTargetAtTime(CONFIG.audio.buses.music * this.music.level, this.context.currentTime, 0.05);
  }

  openMusic() {
    if (!this.canPlay) return null;
    const { input } = this.channel({ bus: 'music', reverb: SONG_RULES.reverb });
    const level = CONFIG.audio.synthGain;
    const close = () => {
      const now = this.context.currentTime;
      input.gain.setValueAtTime(level, now);
      input.gain.linearRampToValueAtTime(0, now + SONG_RULES.fadeOut);
    };
    return { input, close };
  }

  playNote({ input }, { voice, pitch, gain }) {
    if (this.canPlay) this.library.play(SONG_VOICES[voice], input, { pitch, gain });
  }

  startLoop(name, duration) {
    this.stopLoop(name);
    if (!this.canPlay || !LOOPS[name]) return;
    const { stop } = this.library.loop(LOOPS[name], this.channel(LOOPS[name]).input, this.recording(LOOP_RECORDINGS, name));
    const safety = setTimeout(() => this.stopLoop(name), duration * 1000);
    this.loops.set(name, () => {
      clearTimeout(safety);
      stop();
    });
  }

  stopLoop(name) {
    const stop = this.loops.get(name);
    if (!stop) return;
    this.loops.delete(name);
    stop();
  }

  syncBeds(wanted) {
    for (const [name, bed] of this.beds) {
      if (this.canPlay && wanted[name]) continue;
      bed.stop();
      this.beds.delete(name);
    }
    if (!this.canPlay) return;
    const now = this.context.currentTime;
    for (const [name, { level, at = null }] of Object.entries(wanted)) {
      const bed = this.beds.get(name) ?? this.startBed(name, level);
      bed.level.setTargetAtTime(level, now, CONFIG.audio.ambience.smoothing);
      bed.pan?.setTargetAtTime(this.space.pan(at), now, CONFIG.audio.ambience.smoothing);
    }
  }

  startBed(name, level) {
    const channel = this.channel(LOOPS[name]);
    const bed = { ...this.library.loop(LOOPS[name], channel.input, this.recording(LOOP_RECORDINGS, name)), pan: channel.pan };
    bed.level.value = level;
    this.beds.set(name, bed);
    return bed;
  }

  duck(level, duration) {
    if (!this.buses) return;
    const now = this.context.currentTime;
    const { gain } = this.buses.clear;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(level * CONFIG.audio.buses.game, now + duration);
  }

  hush(level, duration) {
    if (!this.buses) return;
    const now = this.context.currentTime;
    this.duck(level, duration);
    const { gain } = this.buses.music;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(level * CONFIG.audio.buses.music * this.music.level, now + duration);
  }

  channel(recipe, pan = 0) {
    const { reverb = 0 } = recipe;
    const bus = this.busOf(recipe);
    const input = this.context.createGain();
    input.gain.value = CONFIG.audio.synthGain;
    const panner = this.context.createStereoPanner?.() ?? null;
    if (panner) panner.pan.value = pan;
    const output = panner ? input.connect(panner) : input;
    output.connect(this.buses[bus]);
    if (reverb > 0) {
      const send = this.context.createGain();
      send.gain.value = reverb;
      output.connect(send).connect(this.reverbs[bus]);
    }
    return { input, pan: panner?.pan ?? null };
  }

  recording(table, name) {
    return this.clips?.prepare(table[name]) ?? null;
  }

  play(name, { at = null, side = null, pitch = 1, gain = 1 } = {}) {
    if (!this.canPlay) return false;
    const sampled = this.samples.has(name);
    const recipe = SOUNDS[name];
    if (!sampled && !recipe) return false;
    const now = this.context.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < (recipe?.gap ?? CONFIG.audio.repeatGap)) return false;
    if (sampled) {
      this.lastPlayed.set(name, now);
      this.playSample(this.nextSample(name));
      return true;
    }
    if (now - this.lastUiAt < (recipe.yields ?? 0)) return false;
    const place = this.space.place(at, recipe.floor);
    if (place.gain <= 0) return false;
    const recording = this.recording(RECORDINGS, name);
    const length = Math.max(SoundLibrary.duration(recipe), ...(recording?.clips ?? []).map(SoundLibrary.clipLength));
    if (!this.voices.claim(name, recipe, now, length)) return false;
    this.lastPlayed.set(name, now);
    if (recipe.bus === 'ui' && !recipe.yields) this.lastUiAt = now;
    this.library.play(recipe, this.channel(recipe, side ?? place.pan).input, { pitch, gain: gain * place.gain, recording });
    return true;
  }
}
