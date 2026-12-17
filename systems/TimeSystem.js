import { CONFIG } from '../data/config.js';

export class TimeSystem {
  constructor() {
    this.phases = [];
  }

  play(phases) {
    this.phases = phases.map((phase) => ({ ...phase, remaining: phase.duration }));
  }

  interrupt(phase) {
    this.phases.unshift({ ...phase, remaining: phase.duration });
  }

  extendStop(duration) {
    const phase = this.phases[0];
    if (phase?.type === 'stop') phase.remaining += duration;
    else this.interrupt({ type: 'stop', duration });
  }

  clear() {
    this.phases = [];
  }

  scale() {
    const phase = this.phases[0];
    if (!phase) return 1;
    return phase.type === 'stop' ? 0 : phase.factor;
  }

  advance(realDt) {
    const phase = this.phases[0];
    if (!phase) return;
    phase.remaining -= realDt;
    if (phase.remaining <= CONFIG.loop.timeEpsilon) this.phases.shift();
  }
}
