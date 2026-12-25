import { CONFIG } from '../../../data/config.js';
import { SOUNDS } from '../../../data/sounds.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { SoundLibrary } from '../../../systems/SoundLibrary.js';

const FLOOR = 0.0001;

export class Mixer {
  constructor(settings, { clips, echo }, seconds) {
    this.settings = settings;
    this.clips = clips;
    this.context = new OfflineAudioContext(2, Math.ceil(seconds * settings.sampleRate), settings.sampleRate);
    this.cursor = 0;
    this.random = new SeededRandom(settings.seed);
    this.library = new SoundLibrary(this.movable());
    const limiter = this.library.createLimiter();
    this.output = this.gainNode(settings.level, limiter.input);
    limiter.output.connect(this.context.destination);
    this.room = this.reverb(echo);
    this.buses = { world: this.bus(), close: this.bus() };
  }

  static echo({ sampleRate, seed, reverb: { seconds, falloff, bright, dark } }) {
    const length = Math.floor(sampleRate * seconds);
    const buffer = new AudioBuffer({ numberOfChannels: 2, length, sampleRate });
    const random = new SeededRandom(seed);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < length; i++) {
        const share = i / length;
        const open = bright * (1 - share) ** 2 + dark;
        smooth += (random.range(-1, 1) - smooth) * open;
        data[i] = smooth * (1 - share) ** falloff * Math.min(1, i / (sampleRate * 0.012));
      }
    }
    return buffer;
  }

  movable() {
    const mixer = this;
    return new Proxy(this.context, {
      get(target, key) {
        if (key === 'currentTime') return mixer.cursor;
        const value = target[key];
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
  }

  gainNode(level, output) {
    const gain = this.context.createGain();
    gain.gain.value = level;
    if (output) gain.connect(output);
    return gain;
  }

  bus() {
    const dry = this.gainNode(1, this.output);
    const send = this.gainNode(1, this.room);
    return { dry, send };
  }

  reverb(echo) {
    this.random.skip(echo.length * echo.numberOfChannels);
    const convolver = this.context.createConvolver();
    convolver.buffer = echo;
    convolver.connect(this.gainNode(this.settings.reverb.level, this.output));
    return convolver;
  }

  curve(param, points, at, smooth = false) {
    if (typeof points === 'number') {
      param.value = points;
      return;
    }
    points.forEach(([time, value], index) => {
      const when = at + time;
      const amount = smooth ? Math.max(FLOOR, value) : value;
      if (index === 0) param.setValueAtTime(amount, Math.max(0, when));
      else if (smooth) param.exponentialRampToValueAtTime(amount, when);
      else param.linearRampToValueAtTime(amount, when);
    });
  }

  strip({ at = 0, bus = 'world', gain = 1, pan = 0, low = null, high = null, drive = 0, send = 0, throb = null, depth = 0.6 }) {
    const { dry, send: wet } = this.buses[bus];
    const panner = this.context.createStereoPanner();
    this.curve(panner.pan, pan, at);
    panner.connect(dry);
    if (send) panner.connect(this.gainNode(send, wet));
    const level = this.gainNode(0, panner);
    this.curve(level.gain, gain, at);
    let input = level;
    if (throb) input = this.throb(input, throb, depth, at);
    if (drive) input = this.library.drive(input, drive);
    if (low) input = this.filter(input, 'lowpass', low, at);
    if (high) input = this.filter(input, 'highpass', high, at);
    return input;
  }

  throb(output, rate, depth, at) {
    const gate = this.gainNode(1 - depth / 2, output);
    const pulse = this.context.createOscillator();
    this.curve(pulse.frequency, rate, at);
    pulse.connect(this.gainNode(depth / 2, gate.gain));
    pulse.start(at);
    return gate;
  }

  filter(output, type, frequency, at, q = 0.7) {
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    this.curve(filter.frequency, frequency, at, true);
    filter.connect(output);
    return filter;
  }

  async perform({ layers, level }, breathe) {
    this.curve(this.output.gain, level, 0);
    for (const layer of layers) {
      this[layer.kind](layer);
      await breathe();
    }
    return this.context.startRendering();
  }

  sides(kind, { wide, shift = 0.6, from = 0, ...layer }) {
    [-1, 1].forEach((side) => this[kind]({ ...layer, pan: side * wide, from: from + (side > 0 ? shift : 0) }));
  }

  reversed(name) {
    const { length, sampleRate, numberOfChannels } = this.clips.get(name);
    const buffer = this.context.createBuffer(numberOfChannels, length, sampleRate);
    for (let channel = 0; channel < numberOfChannels; channel++) buffer.getChannelData(channel).set(this.clips.get(name).getChannelData(channel).slice().reverse());
    return buffer;
  }

  clip(layer) {
    if (layer.wide) {
      this.sides('clip', layer);
      return;
    }
    const { clip, at = 0, speed = 1, from = 0, length, fadeIn = 0.02, fadeOut = 0.1, level = 1, loop = false, backwards = false } = layer;
    const buffer = backwards ? this.reversed(clip) : this.clips.get(clip);
    const played = Math.min(length ?? Infinity, loop ? Infinity : (buffer.duration - from) / speed);
    const fader = this.gainNode(0, this.strip(layer));
    this.curve(fader.gain, [[0, 0], [fadeIn, level], [Math.max(fadeIn, played - fadeOut), level], [played, 0]], at);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.loop = loop;
    source.connect(fader);
    source.start(at, from);
    source.stop(at + played);
  }

  game(layer) {
    const { name, at = 0, pitch = 1, level = 1 } = layer;
    this.cursor = at;
    this.library.play(SOUNDS[name], this.gainNode(CONFIG.audio.synthGain * level, this.strip(layer)), { pitch });
    this.cursor = 0;
  }

  made(layer) {
    const { recipe, at = 0, pitch = 1, level = 1 } = layer;
    this.cursor = at;
    this.library.play(recipe, this.gainNode(level, this.strip(layer)), { pitch });
    this.cursor = 0;
  }

  tone(layer) {
    const { at = 0, length, type = 'sine', pitch, voices = [1] } = layer;
    const output = this.strip(layer);
    voices.forEach((voice) => {
      const [ratio, level, detune = 0] = Array.isArray(voice) ? voice : [voice, 1];
      const oscillator = this.context.createOscillator();
      oscillator.type = type;
      oscillator.detune.value = detune;
      const scaled = typeof pitch === 'number' ? pitch * ratio : pitch.map(([time, value]) => [time, value * ratio]);
      this.curve(oscillator.frequency, scaled, at, true);
      oscillator.connect(this.gainNode(level, output));
      oscillator.start(at);
      oscillator.stop(at + length);
    });
  }

  noise(layer) {
    if (layer.wide) {
      this.sides('noise', layer);
      return;
    }
    const { at = 0, length, filter = 'bandpass', pitch, q = 1, speed = 1 } = layer;
    const source = this.context.createBufferSource();
    source.buffer = this.library.noiseBuffer;
    source.loop = true;
    source.playbackRate.value = speed;
    source.connect(this.filter(this.strip(layer), filter, pitch, at, q));
    source.start(at, this.random.range(0, 1.5));
    source.stop(at + length);
  }

  rise(layer) {
    const { at = 0, length, lowest, voices, every, center, width, type = 'sine' } = layer;
    const output = this.strip(layer);
    const steps = 48;
    for (let voice = 0; voice < voices; voice++) {
      const oscillator = this.context.createOscillator();
      oscillator.type = type;
      const fader = this.gainNode(0, output);
      const heights = Array.from({ length: steps + 1 }, (_, index) => voice + ((index / steps) * length) / every);
      oscillator.frequency.setValueAtTime(lowest * 2 ** heights[0], at);
      oscillator.frequency.exponentialRampToValueAtTime(lowest * 2 ** heights.at(-1), at + length);
      fader.gain.setValueCurveAtTime(Float32Array.from(heights, (height) => Math.exp(-(((height - center) / width) ** 2))), at, length);
      oscillator.connect(fader);
      oscillator.start(at);
      oscillator.stop(at + length);
    }
  }

  grains(layer) {
    const { at = 0, length, count, lean = 1, speeds, levels, spread = 1, grain, clip, from = 0, reach, ...rest } = layer;
    const buffer = this.clips.get(clip);
    for (let index = 0; index < count; index++) {
      const time = at + length * this.random.next() ** lean;
      this.clip({
        ...rest,
        clip,
        at: time,
        from: from + this.random.range(0, reach ?? buffer.duration - from - 0.4),
        length: this.random.range(grain[0], grain[1]),
        speed: this.random.range(speeds[0], speeds[1]),
        level: this.random.range(levels[0], levels[1]),
        gain: 1,
        pan: this.random.range(-spread, spread),
        fadeIn: 0.004,
        fadeOut: grain[0] * 0.7,
      });
    }
  }

  veil({ bus = 'world', points }) {
    const { dry, send } = this.buses[bus];
    [[dry, this.output], [send, this.room]].forEach(([from, to]) => {
      from.disconnect();
      from.connect(this.filter(to, 'lowpass', points, 0));
    });
  }

  hush({ bus = 'world', points }) {
    const { dry, send } = this.buses[bus];
    this.curve(dry.gain, points, 0);
    this.curve(send.gain, points, 0);
  }
}
