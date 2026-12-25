import { CONFIG } from '../../data/config.js';
import { HeavyCharge } from '../HeavyCharge.js';

export class MoonCharge extends HeavyCharge {
  constructor(settings, moon) {
    super(settings);
    this.moon = moon;
  }

  get phases() {
    return this.settings.phases;
  }

  get best() {
    return this.moon.phase;
  }

  get maxSteps() {
    return Math.max(1, this.best);
  }

  get chargeTime() {
    return this.phases[this.best].time;
  }

  isReady() {
    return true;
  }

  update(clock, held, canCharge) {
    const waiting = !this.charging;
    const result = super.update(clock, held, canCharge);
    if (waiting && this.charging) this.chargeStartedAt = this.holdStartedAt;
    return result;
  }

  elapsed(clock) {
    return this.charging ? Math.max(0, clock - this.chargeStartedAt) : 0;
  }

  phase(clock) {
    const elapsed = this.elapsed(clock) + CONFIG.loop.timeEpsilon;
    return this.phases.findLastIndex(({ time }, index) => index <= this.best && elapsed >= time);
  }

  shape(clock) {
    return this.phases[Math.max(0, this.phase(clock))];
  }

  steps(clock) {
    const phase = this.phase(clock);
    return phase < 0 ? 0 : Math.max(1, phase);
  }

  fraction(clock) {
    return Math.min(1, this.elapsed(clock) / this.chargeTime);
  }

  multiplierOf(phase) {
    return phase === this.phases.length - 1 ? this.settings.maxMultiplier : this.phases[phase].multiplier;
  }

  multiplier(clock) {
    return this.multiplierOf(Math.max(0, this.phase(clock)));
  }

  isFull(clock) {
    return this.charging && this.phase(clock) === this.best;
  }

  finish(clock) {
    const phase = this.charging ? this.phase(clock) : -1;
    if (phase < 0) {
      this.cancel();
      return { tap: true };
    }
    const release = { released: true, phase, multiplier: this.multiplierOf(phase), fraction: this.fraction(clock), full: phase === this.best };
    this.cancel();
    this.lastRelease = { time: clock, full: release.full };
    return release;
  }

  cooldownProgress() {
    return 1;
  }
}
