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

  noise(output, { filter = 'bandpass', from, to = from, q = 1, start = 0, attack = 0.005, decay, peak }) {
    const at = this.context.currentTime + start;
    const source = this.context.createBufferSource();
    const biquad = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = this.noiseBuffer;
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

  stagger(output) {
    this.tone(output, { from: 520, to: 260, decay: 0.35, peak: 0.18 });
    this.tone(output, { from: 545, to: 250, decay: 0.35, peak: 0.12 });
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
    [523, 659, 784, 1047].forEach((frequency, index) => {
      this.tone(output, { type: 'triangle', from: frequency, start: index * 0.07, decay: 0.22, peak: 0.2 });
    });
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

  defeat(output) {
    [392, 330, 262, 196].forEach((frequency, index) => {
      this.tone(output, { type: 'triangle', from: frequency, start: index * 0.22, decay: index === 3 ? 1 : 0.35, peak: 0.22 });
    });
  }
}
