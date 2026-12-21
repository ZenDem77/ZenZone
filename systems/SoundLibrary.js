import { CONFIG } from '../data/config.js';

export class SoundLibrary {
  constructor(context) {
    this.context = context;
    this.noiseBuffer = this.createNoiseBuffer(1);
  }

  createNoiseBuffer(seconds) {
    const length = Math.floor(this.context.sampleRate * seconds);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  envelope(gainNode, start, peak, attack, decay) {
    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.exponentialRampToValueAtTime(peak, start + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
  }

  tone(output, { type = 'sine', from, to = from, start = 0, attack = 0.005, decay, peak, detune = 0 }) {
    const at = this.context.currentTime + start;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.detune.value = detune;
    oscillator.frequency.setValueAtTime(from, at);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, at + attack + decay);
    this.envelope(gain, at, peak, attack, decay);
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(at + attack + decay + 0.05);
  }

  noise(output, { filter = 'bandpass', from, to = from, q = 1, start = 0, attack = 0.005, decay, peak, loop = false }) {
    const at = this.context.currentTime + start;
    const source = this.context.createBufferSource();
    const biquad = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = this.noiseBuffer;
    source.loop = loop;
    biquad.type = filter;
    biquad.Q.value = q;
    biquad.frequency.setValueAtTime(from, at);
    if (to !== from) biquad.frequency.exponentialRampToValueAtTime(to, at + attack + decay);
    this.envelope(gain, at, peak, attack, decay);
    source.connect(biquad).connect(gain).connect(output);
    source.start(at, Math.random() * 0.5);
    source.stop(at + attack + decay + 0.05);
  }

  swordSwing(output) {
    this.noise(output, { from: 700, to: 2600, q: 2.5, attack: 0.03, decay: 0.14, peak: 0.35 });
  }

  bowShot(output) {
    this.tone(output, { type: 'triangle', from: 260, to: 150, decay: 0.12, peak: 0.3 });
    this.noise(output, { filter: 'highpass', from: 3000, decay: 0.03, peak: 0.2 });
  }

  hit(output) {
    this.tone(output, { from: 190, to: 80, decay: 0.09, peak: 0.45 });
    this.noise(output, { filter: 'lowpass', from: 1800, to: 500, decay: 0.07, peak: 0.3 });
  }

  hurt(output) {
    this.tone(output, { type: 'square', from: 150, to: 70, decay: 0.16, peak: 0.18 });
    this.noise(output, { filter: 'lowpass', from: 900, decay: 0.12, peak: 0.35 });
  }

  enemyDeath(output) {
    this.tone(output, { type: 'triangle', from: 420, to: 70, decay: 0.32, peak: 0.3 });
    this.noise(output, { filter: 'lowpass', from: 2400, to: 200, attack: 0.01, decay: 0.3, peak: 0.25 });
  }


  redStun(output) {
    const { volume, thud, ring } = CONFIG.audio.stun.red;
    this.sweepTone(output, { type: 'sine', from: thud.from, to: thud.to, sweep: thud.sweep, decay: thud.decay, peak: volume });
    this.vibratoTone(output, { frequency: ring.frequency, rate: ring.vibratoRate, depth: ring.vibratoDepth, decay: ring.decay, peak: volume * ring.level });
  }

  goldStun(output) {
    const { volume, boom, clang, noise } = CONFIG.audio.stun.gold;
    this.sweepTone(output, { type: 'sine', from: boom.from, to: boom.to, sweep: boom.sweep, decay: boom.decay, peak: volume });
    for (const frequency of clang.frequencies) {
      for (const detune of [-clang.detuneCents, clang.detuneCents]) {
        this.tone(output, { type: 'triangle', from: frequency, decay: clang.decay, peak: (volume * clang.level) / 2, detune });
      }
    }
    this.noise(output, { filter: 'lowpass', from: noise.cutoff, decay: noise.duration, peak: volume * noise.level });
  }

  tutorialChime(output) {
    const { from, to, sweep, volume } = CONFIG.audio.tutorialChime;
    this.sweepTone(output, { type: 'sine', from, to, sweep, decay: sweep, peak: volume });
  }

  useMaterial(output) {
    const { noise, tone, volume } = CONFIG.audio.useMaterial;
    this.noise(output, { filter: 'highpass', from: noise.cutoff, decay: noise.duration, peak: volume });
    this.tone(output, { from: tone.frequency, decay: tone.duration, peak: volume });
  }

  pageTurn(output) {
    const { frequency, q, duration, volume } = CONFIG.audio.pageTurn;
    this.noise(output, { filter: 'bandpass', from: frequency, q, decay: duration, peak: volume });
  }

  guideOpen(output) {
    const { rustle, thock } = CONFIG.audio.guide.open;
    this.noise(output, { filter: 'bandpass', from: rustle.frequency, q: rustle.q, attack: 0.01, decay: rustle.duration, peak: rustle.volume });
    this.tone(output, { type: 'triangle', from: thock.from, to: thock.to, decay: thock.duration, peak: thock.volume });
    this.noise(output, { filter: 'lowpass', from: thock.cutoff, decay: thock.duration, peak: thock.noiseVolume });
  }

  guideInk(output) {
    const { frequency, q, duration, volume } = CONFIG.audio.guide.ink;
    this.noise(output, { filter: 'bandpass', from: frequency, q, attack: 0.002, decay: duration, peak: volume });
  }

  guideSpotlight(output) {
    const { from, to, sweep, volume, air } = CONFIG.audio.guide.spotlight;
    this.sweepTone(output, { type: 'sine', from, to, sweep, decay: sweep, peak: volume });
    this.noise(output, { filter: 'bandpass', from: air.frequency, q: air.q, attack: sweep / 2, decay: sweep / 2, peak: air.volume });
  }

  guideTimeStop(output) {
    const { from, to, duration, volume, tone } = CONFIG.audio.guide.timeStop;
    this.noise(output, { filter: 'lowpass', from, to, attack: 0.01, decay: duration, peak: volume });
    this.tone(output, { from: tone.from, to: tone.to, decay: duration, peak: tone.volume });
  }

  guideFlick(output) {
    const { from, to, q, duration, volume } = CONFIG.audio.guide.flick;
    this.noise(output, { filter: 'bandpass', from, to, q, attack: 0.003, decay: duration, peak: volume });
  }

  guideBookClose(output) {
    const { from, to, duration, volume, cutoff, noiseVolume } = CONFIG.audio.guide.bookClose;
    this.tone(output, { from, to, decay: duration, peak: volume });
    this.noise(output, { filter: 'lowpass', from: cutoff, decay: duration / 2, peak: noiseVolume });
  }

  pickup(output) {
    const { from, to, sweep, volume } = CONFIG.audio.pickup;
    this.sweepTone(output, { type: 'sine', from, to, sweep, decay: sweep, peak: volume });
  }

  bossFocus(output) {
    const { from, to, sweep, cutoff, volume } = CONFIG.audio.bossFocus;
    const at = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + sweep);
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    this.envelope(gain, at, volume, 0.005, sweep);
    oscillator.connect(filter).connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(at + sweep + 0.05);
  }

  stunRecover(output) {
    const { from, to, sweep, decay, volume } = CONFIG.audio.stun.recover;
    this.sweepTone(output, { type: 'sine', from, to, sweep, decay, peak: volume });
  }

  stunLoop(output, duration) {
    const { frequency, tremoloRate, volume, fadeOut } = CONFIG.audio.stun.loop;
    const at = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const tremolo = this.context.createOscillator();
    const tremoloDepth = this.context.createGain();
    const level = this.context.createGain();
    const fader = this.context.createGain();
    oscillator.frequency.value = frequency;
    tremolo.frequency.value = tremoloRate;
    tremoloDepth.gain.value = volume / 2;
    level.gain.value = volume / 2;
    fader.gain.setValueAtTime(1, at);
    tremolo.connect(tremoloDepth).connect(level.gain);
    oscillator.connect(level).connect(fader).connect(output);
    oscillator.start(at);
    tremolo.start(at);
    const stop = () => {
      const now = this.context.currentTime;
      fader.gain.cancelScheduledValues(now);
      fader.gain.setValueAtTime(fader.gain.value, now);
      fader.gain.linearRampToValueAtTime(0, now + fadeOut);
      oscillator.stop(now + fadeOut + 0.02);
      tremolo.stop(now + fadeOut + 0.02);
    };
    const safety = setTimeout(stop, duration * 1000);
    return () => {
      clearTimeout(safety);
      stop();
    };
  }

  sweepTone(output, { type, from, to, sweep, decay, peak }) {
    const at = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + sweep);
    this.envelope(gain, at, peak, 0.005, Math.max(sweep, decay));
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(at + Math.max(sweep, decay) + 0.05);
  }

  vibratoTone(output, { frequency, rate, depth, decay, peak }) {
    const at = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const lfo = this.context.createOscillator();
    const lfoGain = this.context.createGain();
    const gain = this.context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    lfo.frequency.value = rate;
    lfoGain.gain.value = depth;
    lfo.connect(lfoGain).connect(oscillator.frequency);
    this.envelope(gain, at, peak, 0.005, decay);
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    lfo.start(at);
    oscillator.stop(at + decay + 0.05);
    lfo.stop(at + decay + 0.05);
  }

  redCue(output) {
    this.tone(output, { type: 'sawtooth', from: 150, to: 110, attack: 0.02, decay: 0.3, peak: 0.12 });
    this.tone(output, { from: 75, to: 60, attack: 0.02, decay: 0.3, peak: 0.3 });
  }

  goldCue(output) {
    this.tone(output, { from: 1568, attack: 0.003, decay: 0.45, peak: 0.22 });
    this.tone(output, { from: 2349, attack: 0.003, decay: 0.3, peak: 0.12 });
    this.tone(output, { from: 3136, start: 0.05, attack: 0.003, decay: 0.25, peak: 0.08 });
  }

  dash(output) {
    this.noise(output, { from: 400, to: 1800, q: 1.5, attack: 0.04, decay: 0.16, peak: 0.3 });
  }

  evade(output) {
    this.noise(output, { filter: 'lowpass', from: 2400, to: 180, attack: 0.05, decay: 0.8, peak: 0.35 });
    this.tone(output, { from: 330, to: 110, attack: 0.05, decay: 0.8, peak: 0.12 });
    this.tone(output, { from: 330, to: 110, attack: 0.05, decay: 0.8, peak: 0.12, detune: 14 });
  }

  parry(output) {
    this.noise(output, { filter: 'highpass', from: 4200, attack: 0.001, decay: 0.035, peak: 0.6 });
    this.tone(output, { from: 120, to: 48, attack: 0.002, decay: 0.2, peak: 0.6 });
    const base = 340;
    const partials = [
      { ratio: 1, peak: 0.28, decay: 1.1 },
      { ratio: 2.76, peak: 0.2, decay: 0.8 },
      { ratio: 5.4, peak: 0.12, decay: 0.5 },
      { ratio: 8.93, peak: 0.08, decay: 0.3 },
      { ratio: 13.3, peak: 0.05, decay: 0.18 },
    ];
    for (const partial of partials) {
      this.tone(output, { type: 'triangle', from: base * partial.ratio, attack: 0.001, decay: partial.decay, peak: partial.peak });
      this.tone(output, { from: base * partial.ratio, attack: 0.001, decay: partial.decay * 0.8, peak: partial.peak * 0.5, detune: 9 });
    }
  }

  levelUp(output) {
    const { notes, noteGap, noteDecay, noteVolume, boom } = CONFIG.audio.levelUp;
    notes.forEach((frequency, index) => {
      this.tone(output, { type: 'triangle', from: frequency, start: index * noteGap, decay: noteDecay, peak: noteVolume });
    });
    this.tone(output, { from: boom.from, to: boom.to, decay: boom.duration, peak: boom.volume });
  }

  heal(output) {
    const { notes, noteGap, noteDecay, volume, shimmer } = CONFIG.audio.heal;
    notes.forEach((frequency, index) => {
      this.tone(output, { type: 'sine', from: frequency, start: index * noteGap, attack: 0.02, decay: noteDecay, peak: volume });
    });
    this.noise(output, { filter: 'bandpass', from: shimmer.from, to: shimmer.to, q: 4, attack: 0.05, decay: shimmer.duration, peak: shimmer.volume });
  }

  healSparkle(output) {
    this.sparkle(output, CONFIG.audio.healSparkle.player);
  }

  healSparkleEnemy(output) {
    this.sparkle(output, CONFIG.audio.healSparkle.enemy);
  }

  sparkle(output, volume) {
    const { steps, notes, count, gap, gapJitter, detune, decay, shimmer } = CONFIG.audio.healSparkle;
    const base = notes[Math.floor(Math.random() * notes.length)];
    const total = count[0] + Math.floor(Math.random() * (count[1] - count[0] + 1));
    let start = 0;
    for (let i = 0; i < total; i++) {
      const frequency = base * steps[i % steps.length] * (1 + (Math.random() * 2 - 1) * detune);
      this.tone(output, { type: 'sine', from: frequency, to: frequency * 1.02, start, attack: 0.004, decay, peak: volume });
      start += gap * (1 + (Math.random() * 2 - 1) * gapJitter);
    }
    this.noise(output, { filter: 'bandpass', from: shimmer.from, to: shimmer.to, q: 5, attack: 0.03, decay: shimmer.duration, peak: volume * shimmer.volume });
  }

  statTick(output) {
    const { frequency, duration, volume } = CONFIG.audio.statTick;
    this.tone(output, { type: 'square', from: frequency, attack: 0.002, decay: duration, peak: volume });
  }

  bossLock(output) {
    this.tone(output, { from: 90, to: 38, attack: 0.005, decay: 0.5, peak: 0.6 });
    this.noise(output, { filter: 'lowpass', from: 400, to: 80, decay: 0.4, peak: 0.45 });
    this.tone(output, { type: 'square', from: 196, start: 0.12, attack: 0.002, decay: 0.18, peak: 0.12 });
    this.tone(output, { type: 'square', from: 185, start: 0.22, attack: 0.002, decay: 0.3, peak: 0.1 });
  }

  victory(output) {
    [392, 523, 659, 784, 1047].forEach((frequency, index) => {
      this.tone(output, { type: 'triangle', from: frequency, start: index * 0.11, decay: index === 4 ? 0.9 : 0.3, peak: 0.22 });
    });
  }

  playerDeath(output) {
    const { thud, crumble, wind } = CONFIG.audio.playerDeath;
    this.tone(output, { type: 'sine', from: thud.from, to: thud.to, decay: thud.decay, peak: thud.volume });
    this.noise(output, { filter: 'lowpass', from: crumble.from, to: crumble.to, start: crumble.delay, decay: crumble.decay, peak: crumble.volume });
    this.noise(output, { filter: 'bandpass', from: wind.from, to: wind.to, q: wind.q, start: wind.delay, attack: wind.attack, decay: wind.decay, peak: wind.volume, loop: true });
  }

  defeat(output) {
    [392, 330, 262, 196].forEach((frequency, index) => {
      this.tone(output, { type: 'triangle', from: frequency, start: index * 0.22, decay: index === 3 ? 1 : 0.35, peak: 0.22 });
    });
  }
}
