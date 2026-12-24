import { CONFIG } from '../data/config.js';

const SILENCE = 0.0001;

export class SoundLibrary {
  constructor(context) {
    this.context = context;
    this.noiseBuffer = this.createNoiseBuffer(2);
    this.crackleBuffer = this.createCrackleBuffer(CONFIG.audio.crackle);
    this.flickerBuffer = this.createFlickerBuffer(CONFIG.audio.flicker);
    this.driveCurves = new Map();
  }

  createFlickerBuffer({ seconds, perSecond }) {
    const { sampleRate } = this.context;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.context.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    const count = seconds * perSecond;
    const points = Array.from({ length: count }, () => Math.random() * 2 - 1);
    for (let i = 0; i < length; i++) {
      const at = (i / length) * count;
      const index = Math.floor(at);
      const blend = (1 - Math.cos((at - index) * Math.PI)) / 2;
      data[i] = points[index] * (1 - blend) + points[(index + 1) % count] * blend;
    }
    return buffer;
  }

  driveCurve(amount) {
    if (!this.driveCurves.has(amount)) {
      const { points } = CONFIG.audio.limiter;
      const curve = Float32Array.from({ length: points }, (_, i) => Math.tanh(((i / (points - 1)) * 2 - 1) * amount) / Math.tanh(amount));
      this.driveCurves.set(amount, curve);
    }
    return this.driveCurves.get(amount);
  }

  drive(output, amount) {
    const shaper = this.context.createWaveShaper();
    shaper.curve = this.driveCurve(amount);
    shaper.connect(output);
    return shaper;
  }

  scatter(output, spread) {
    const panner = this.context.createStereoPanner?.();
    if (!panner) return output;
    panner.pan.value = (Math.random() * 2 - 1) * Math.min(1, spread);
    panner.connect(output);
    return panner;
  }

  flicker(param, { rate, depth }, level, at) {
    const source = this.context.createBufferSource();
    const amount = this.context.createGain();
    source.buffer = this.flickerBuffer;
    source.loop = true;
    source.playbackRate.value = rate / CONFIG.audio.flicker.perSecond;
    amount.gain.value = (level * depth) / 2;
    source.connect(amount).connect(param);
    source.start(at, Math.random() * CONFIG.audio.flicker.seconds);
    return source;
  }

  flickerGate(output, settings, at, end) {
    const gate = this.context.createGain();
    gate.gain.value = 1 - settings.depth / 2;
    this.flicker(gate.gain, settings, 1, at).stop(end);
    gate.connect(output);
    return gate;
  }

  createCrackleBuffer({ seconds, perSecond, snap, quietest }) {
    const { sampleRate } = this.context;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.context.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let count = 0; count < seconds * perSecond; count++) {
      const at = Math.floor(Math.random() * length);
      const level = quietest + (1 - quietest) * Math.random() ** 2;
      const size = Math.floor(sampleRate * snap * (0.4 + Math.random()));
      for (let i = 0; i < size && at + i < length; i++) data[at + i] += (Math.random() * 2 - 1) * level * (1 - i / size) ** 2;
    }
    return buffer;
  }

  createNoiseBuffer(seconds) {
    const length = Math.floor(this.context.sampleRate * seconds);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  createReverb() {
    const { duration, falloff, level, damping } = CONFIG.audio.reverb;
    const { sampleRate } = this.context;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.context.createBuffer(2, length, sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** falloff;
    }
    const convolver = this.context.createConvolver();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    convolver.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = damping;
    gain.gain.value = level;
    convolver.connect(filter).connect(gain);
    return { input: convolver, output: gain };
  }

  createLimiter() {
    const { knee, ceiling, range, points } = CONFIG.audio.limiter;
    const curve = new Float32Array(points);
    for (let i = 0; i < points; i++) {
      const value = ((i / (points - 1)) * 2 - 1) * range;
      const size = Math.abs(value);
      const limited = size <= knee ? size : knee + (ceiling - knee) * Math.tanh((size - knee) / (ceiling - knee));
      curve[i] = Math.sign(value) * limited;
    }
    const input = this.context.createGain();
    const shaper = this.context.createWaveShaper();
    input.gain.value = 1 / range;
    shaper.curve = curve;
    input.connect(shaper);
    return { input, output: shaper };
  }

  static between([min, max]) {
    return min + Math.random() * (max - min);
  }

  static spread(amount = 0) {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  static layerLength({ start = 0, attack = 0.005, hold = 0, decay }) {
    return start + attack + hold + decay;
  }

  static runLength({ notes, pick, gap, jitter = 0, start = 0, voice, lastDecay = voice.decay }) {
    const count = pick ? pick[1] : notes.length;
    return start + (count - 1) * gap * (1 + jitter) + (voice.attack ?? 0.005) + Math.max(voice.decay, lastDecay);
  }

  static duration({ tones = [], noises = [], bells = [], crackles = [], choirs = [], runs = [], variants = [] }) {
    const lengths = [...tones, ...noises, ...bells, ...crackles, ...choirs].map(SoundLibrary.layerLength);
    return Math.max(0, ...lengths, ...runs.map(SoundLibrary.runLength), ...variants.map(SoundLibrary.duration));
  }

  envelope(gainNode, start, peak, attack, decay, swell = 0) {
    gainNode.gain.setValueAtTime(SILENCE, start);
    if (swell) gainNode.gain.exponentialRampToValueAtTime(peak * swell, start + attack * CONFIG.audio.swellLead);
    gainNode.gain.exponentialRampToValueAtTime(peak, start + attack);
    gainNode.gain.exponentialRampToValueAtTime(SILENCE, start + attack + decay);
  }

  sweep(param, from, to, at, duration) {
    param.setValueAtTime(from, at);
    if (to !== from) param.exponentialRampToValueAtTime(to, at + duration);
  }

  static clipLength({ buffer, rate = 1, start = 0, from = 0, length = Infinity }) {
    return start + Math.min(length, (buffer.duration - from) / rate);
  }

  play(recipe, output, { pitch = 1, gain = 1, recording = null } = {}) {
    const { vary = {}, variants, gain: trim = 1 } = recipe;
    const tuned = pitch * SoundLibrary.spread(vary.pitch);
    const level = this.context.createGain();
    const loudness = gain * SoundLibrary.spread(vary.gain);
    level.gain.value = loudness * trim * (recording?.synth ?? 1);
    level.connect(output);
    const target = recipe.drive ? this.drive(level, recipe.drive) : level;
    this.layers(target, recipe, tuned);
    if (variants) this.layers(target, variants[Math.floor(Math.random() * variants.length)], tuned);
    recording?.clips.forEach((layer) => this.clip(output, layer, tuned, loudness * recording.level));
  }

  layers(output, { tones = [], noises = [], bells = [], crackles = [], choirs = [], runs = [] }, pitch) {
    tones.forEach((layer) => this.tone(output, layer, pitch));
    noises.forEach((layer) => this.noise(output, layer, pitch));
    bells.forEach((layer) => this.bell(output, layer, pitch));
    crackles.forEach((layer) => this.crackle(output, layer, pitch));
    choirs.forEach((layer) => this.choir(output, layer, pitch));
    runs.forEach((run) => this.run(output, run, pitch));
  }

  clip(output, { buffer, gain: share = 1, rate = 1, start = 0, from = 0, attack = 0, length = Infinity }, pitch, loudness) {
    const at = this.context.currentTime + start;
    const speed = rate * pitch;
    const full = (buffer.duration - from) / speed;
    const played = Math.min(length, full);
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    gain.gain.setValueAtTime(attack ? 0 : share * loudness, at);
    if (attack) gain.gain.linearRampToValueAtTime(share * loudness, at + Math.min(attack, played));
    if (played < full) {
      const fade = Math.min(CONFIG.audio.clipFade, played - Math.min(attack, played));
      gain.gain.setValueAtTime(share * loudness, at + played - fade);
      gain.gain.linearRampToValueAtTime(0, at + played);
    }
    source.connect(gain).connect(output);
    source.start(at, from);
    source.stop(at + played + 0.02);
  }

  loopClip(output, { buffer, gain: share = 1, rate = 1 }, level, at) {
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    gain.gain.value = share * level;
    source.connect(gain).connect(output);
    source.start(at, Math.random() * buffer.duration);
    return [source];
  }

  buzz(output, { rate, depth, shape = 'square' }, at, end) {
    const gate = this.context.createGain();
    gate.gain.value = 1 - depth / 2;
    const oscillator = this.modulate(gate.gain, rate, depth / 2, at);
    oscillator.type = shape;
    oscillator.stop(end);
    gate.connect(output);
    return gate;
  }

  crackle(output, { filter = 'highpass', from, to = from, q = 0.7, speed = 1, start = 0, attack = 0.002, decay, peak, swell = 0 }, pitch = 1) {
    const at = this.context.currentTime + start;
    const source = this.context.createBufferSource();
    const biquad = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = this.crackleBuffer;
    source.loop = true;
    source.playbackRate.value = speed;
    biquad.type = filter;
    biquad.Q.value = q;
    this.sweep(biquad.frequency, from * pitch, to * pitch, at, attack + decay);
    this.envelope(gain, at, peak, attack, decay, swell);
    source.connect(biquad).connect(gain).connect(output);
    source.start(at, Math.random());
    source.stop(at + attack + decay + 0.05);
  }

  choir(output, { notes, glide = 1, vowel, start = 0, attack, hold = 0, decay, peak }, pitch = 1) {
    const { detune, vibrato } = CONFIG.audio.choir;
    const at = this.context.currentTime + start;
    const length = attack + hold + decay;
    const blend = this.context.createGain();
    const gain = this.context.createGain();
    blend.gain.value = 1 / notes.length;
    vowel.forEach(({ frequency, q, level }) => {
      const formant = this.context.createBiquadFilter();
      const share = this.context.createGain();
      formant.type = 'bandpass';
      formant.frequency.value = frequency;
      formant.Q.value = q;
      share.gain.value = level;
      blend.connect(formant).connect(share).connect(gain);
    });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.setValueAtTime(peak, at + attack + hold);
    gain.gain.linearRampToValueAtTime(0, at + length);
    gain.connect(output);
    notes.forEach((note) => [-1, 1].forEach((side) => {
      const singer = this.context.createOscillator();
      singer.type = 'sawtooth';
      singer.detune.value = side * detune * (0.6 + Math.random() * 0.8);
      this.sweep(singer.frequency, note * pitch, note * glide * pitch, at, length);
      this.modulate(singer.frequency, vibrato.rate * (0.85 + Math.random() * 0.3), note * pitch * vibrato.depth, at).stop(at + length + 0.05);
      singer.connect(blend);
      singer.start(at);
      singer.stop(at + length + 0.05);
    }));
  }

  tone(output, { type = 'sine', from, to = from, start = 0, attack = 0.005, decay, peak, detune = 0, wobble = null, buzz = null, swell = 0 }, pitch = 1) {
    const at = this.context.currentTime + start;
    const end = at + attack + decay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.detune.value = detune;
    this.sweep(oscillator.frequency, from * pitch, to * pitch, at, attack + decay);
    this.envelope(gain, at, peak, attack, decay, swell);
    oscillator.connect(gain).connect(buzz ? this.buzz(output, buzz, at, end) : output);
    if (wobble) this.modulate(oscillator.frequency, wobble.rate, wobble.depth * pitch, at).stop(end);
    oscillator.start(at);
    oscillator.stop(end + 0.05);
  }

  noise(output, { filter = 'bandpass', from, to = from, q = 1, start = 0, attack = 0.005, decay, peak, buzz = null, flicker = null, swell = 0 }, pitch = 1) {
    const at = this.context.currentTime + start;
    const end = at + attack + decay + 0.05;
    const gated = buzz ? this.buzz(output, buzz, at, end) : output;
    const source = this.context.createBufferSource();
    const biquad = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    biquad.type = filter;
    biquad.Q.value = q;
    this.sweep(biquad.frequency, from * pitch, to * pitch, at, attack + decay);
    this.envelope(gain, at, peak, attack, decay, swell);
    source.connect(biquad).connect(gain).connect(flicker ? this.flickerGate(gated, flicker, at, end) : gated);
    source.start(at, Math.random());
    source.stop(end);
  }

  bell(output, { from, to = from, ratio, index, start = 0, attack = 0.002, decay, peak, swell = 0 }, pitch = 1) {
    const at = this.context.currentTime + start;
    const length = attack + decay;
    const carrier = this.context.createOscillator();
    const modulator = this.context.createOscillator();
    const depth = this.context.createGain();
    const gain = this.context.createGain();
    this.sweep(carrier.frequency, from * pitch, to * pitch, at, length);
    this.sweep(modulator.frequency, from * ratio * pitch, to * ratio * pitch, at, length);
    this.sweep(depth.gain, from * ratio * index * pitch, 1, at, length);
    this.envelope(gain, at, peak, attack, decay, swell);
    modulator.connect(depth).connect(carrier.frequency);
    carrier.connect(gain).connect(output);
    for (const oscillator of [carrier, modulator]) {
      oscillator.start(at);
      oscillator.stop(at + length + 0.05);
    }
  }

  run(output, { notes, pick = null, gap, jitter = 0, start = 0, voice, lastDecay = voice.decay, spread = 0 }, pitch) {
    const count = pick ? Math.round(SoundLibrary.between(pick)) : notes.length;
    let at = start;
    for (let i = 0; i < count; i++) {
      const from = notes[pick ? Math.floor(Math.random() * notes.length) : i];
      const decay = i === count - 1 ? lastDecay : voice.decay;
      this[voice.kind](spread ? this.scatter(output, spread) : output, { ...voice, from, to: from * (voice.rise ?? 1), start: at, decay }, pitch);
      at += gap * SoundLibrary.spread(jitter);
    }
  }

  modulate(param, rate, depth, at) {
    const oscillator = this.context.createOscillator();
    const amount = this.context.createGain();
    oscillator.frequency.value = rate;
    amount.gain.value = depth;
    oscillator.connect(amount).connect(param);
    oscillator.start(at);
    return oscillator;
  }

  loop({ tones = [], noises = [], crackles = [], fadeIn, fadeOut }, output, recording = null) {
    const at = this.context.currentTime;
    const fader = this.context.createGain();
    const level = this.context.createGain();
    const synth = this.context.createGain();
    synth.gain.value = recording?.synth ?? 1;
    synth.connect(level);
    const clips = (recording?.clips ?? []).map((layer) => this.loopClip(level, layer, recording.level, at));
    const sources = [...tones.map((layer) => this.loopTone(synth, layer, at)), ...noises.map((layer) => this.loopNoise(synth, layer, at)), ...crackles.map((layer) => this.loopNoise(synth, layer, at, this.crackleBuffer)), ...clips].flat();
    fader.gain.setValueAtTime(0, at);
    fader.gain.linearRampToValueAtTime(1, at + fadeIn);
    level.connect(fader).connect(output);
    const stop = () => {
      const now = this.context.currentTime;
      const value = Math.min(1, (now - at) / fadeIn);
      fader.gain.cancelScheduledValues(now);
      fader.gain.setValueAtTime(value, now);
      fader.gain.linearRampToValueAtTime(0, now + fadeOut);
      sources.forEach((source) => source.stop(now + fadeOut + 0.02));
    };
    return { level: level.gain, stop };
  }

  loopLevel(output, { level, pulse = null, flicker = null }, at) {
    const gain = this.context.createGain();
    const depth = pulse ? (level * pulse.depth) / 2 : 0;
    gain.gain.value = level - depth - (flicker ? (level * flicker.depth) / 2 : 0);
    gain.connect(output);
    const modulators = pulse ? [this.modulate(gain.gain, pulse.rate, depth, at)] : [];
    if (flicker) modulators.push(this.flicker(gain.gain, flicker, level, at));
    return { gain, modulators };
  }

  loopTone(output, layer, at) {
    const { type = 'sine', from, wobble = null } = layer;
    const { gain, modulators } = this.loopLevel(output, layer, at);
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = from;
    if (wobble) modulators.push(this.modulate(oscillator.frequency, wobble.rate, wobble.depth, at));
    oscillator.connect(gain);
    oscillator.start(at);
    return [oscillator, ...modulators];
  }

  loopNoise(output, layer, at, buffer = this.noiseBuffer) {
    const { filter = 'bandpass', from, q = 1, sweep = null, speed = 1 } = layer;
    const { gain, modulators } = this.loopLevel(output, layer, at);
    const source = this.context.createBufferSource();
    const biquad = this.context.createBiquadFilter();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.loop = true;
    biquad.type = filter;
    biquad.Q.value = q;
    biquad.frequency.value = from;
    if (sweep) modulators.push(this.modulate(biquad.frequency, sweep.rate, sweep.depth, at));
    source.connect(biquad).connect(gain);
    source.start(at, Math.random());
    return [source, ...modulators];
  }
}
