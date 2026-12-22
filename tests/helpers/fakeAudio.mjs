export class FakeAudioContext {
  constructor() {
    this.currentTime = 1;
    this.state = 'running';
    this.sampleRate = 8000;
    this.problems = [];
    this.sources = [];
    this.pending = [];
    this.destination = this.node('destination');
  }

  check(label, ...values) {
    if (values.some((value) => !Number.isFinite(value))) this.problems.push(`${label}: ${values}`);
  }

  param(label) {
    const param = {
      value: 0,
      setValueAtTime: (value, time) => { this.check(label, value, time); param.value = value; },
      exponentialRampToValueAtTime: (value, time) => { this.check(label, value, time); if (value <= 0) this.problems.push(`${label}: ramp to ${value}`); },
      linearRampToValueAtTime: (value, time) => this.check(label, value, time),
      setTargetAtTime: (value, time, constant) => this.check(label, value, time, constant),
      cancelScheduledValues: () => {},
    };
    return param;
  }

  node(label, params = []) {
    const node = { connect: (target) => { if (!target) this.problems.push(`${label}: connected to nothing`); return target; } };
    params.forEach((name) => { node[name] = this.param(`${label}.${name}`); });
    return node;
  }

  source(label, params) {
    const node = this.node(label, params);
    const entry = { stopped: false };
    node.start = (time = 0) => { this.check(`${label}.start`, time); this.sources.push(entry); };
    node.stop = (time = 0) => { this.check(`${label}.stop`, time); entry.stopped = true; };
    return node;
  }

  suspend() {
    this.pending.push('suspended');
  }

  resume() {
    this.pending.push('running');
  }

  settle() {
    this.state = this.pending.at(-1) ?? this.state;
    this.pending = [];
  }

  openSources() {
    return this.sources.filter((entry) => !entry.stopped).length;
  }

  createGain() { return this.node('gain', ['gain']); }
  createBiquadFilter() { return this.node('filter', ['frequency', 'Q']); }
  createStereoPanner() { return this.node('panner', ['pan']); }
  createConvolver() { return this.node('convolver'); }
  createWaveShaper() { return this.node('shaper'); }
  createOscillator() { return this.source('oscillator', ['frequency', 'detune']); }
  createBufferSource() { return this.source('buffer', ['playbackRate']); }
  createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
}
