import { CONFIG } from '../data/config.js';

export class HeavyCharge {
  constructor(settings) {
    this.settings = settings;
    this.cooldownEndsAt = -Infinity;
    this.holdStartedAt = null;
    this.chargeStartedAt = null;
    this.lastRelease = null;
  }

  get rules() {
    return CONFIG.heavyAttack;
  }

  get holding() {
    return this.holdStartedAt !== null;
  }

  get charging() {
    return this.chargeStartedAt !== null;
  }

  get maxSteps() {
    return Math.ceil(this.settings.chargeTime / this.rules.stepDuration - CONFIG.loop.timeEpsilon);
  }

  isReady(clock) {
    return clock >= this.cooldownEndsAt - CONFIG.loop.timeEpsilon;
  }

  makeReady() {
    this.cooldownEndsAt = -Infinity;
  }

  press(time) {
    this.holdStartedAt = time;
    this.chargeStartedAt = null;
  }

  beginCharge(clock) {
    this.holdStartedAt = clock - this.rules.heavyTapThreshold;
    this.chargeStartedAt = clock;
  }

  cancel() {
    this.holdStartedAt = null;
    this.chargeStartedAt = null;
  }

  keep() {
    const { holdStartedAt, chargeStartedAt } = this;
    return { holdStartedAt, chargeStartedAt };
  }

  take({ holdStartedAt, chargeStartedAt }) {
    Object.assign(this, { holdStartedAt, chargeStartedAt });
  }

  update(clock, held, canCharge) {
    if (!this.holding) return null;
    if (!held) return this.finish(clock);
    const chargeAt = this.holdStartedAt + this.rules.heavyTapThreshold;
    if (!this.charging && canCharge && clock > chargeAt + CONFIG.loop.timeEpsilon) this.chargeStartedAt = chargeAt;
    return null;
  }

  finish(clock) {
    if (!this.charging) {
      this.cancel();
      return { tap: true };
    }
    const release = { released: true, multiplier: this.multiplier(clock), fraction: this.fraction(clock), full: this.isFull(clock) };
    this.cancel();
    this.cooldownEndsAt = clock + this.settings.cooldown;
    this.lastRelease = { time: clock, full: release.full };
    return release;
  }

  elapsed(clock) {
    if (!this.charging) return 0;
    return Math.min(this.settings.chargeTime, Math.max(0, clock - this.chargeStartedAt));
  }

  fraction(clock) {
    return this.elapsed(clock) / this.settings.chargeTime;
  }

  steps(clock) {
    if (this.elapsed(clock) >= this.settings.chargeTime - CONFIG.loop.timeEpsilon) return this.maxSteps;
    const steps = Math.floor((this.elapsed(clock) + CONFIG.loop.timeEpsilon) / this.rules.stepDuration);
    return Math.min(this.maxSteps, steps);
  }

  multiplier(clock) {
    const { heavyBaseMultiplier, maxMultiplier, stepDuration } = { ...this.rules, ...this.settings };
    const perStep = ((maxMultiplier - heavyBaseMultiplier) * stepDuration) / this.settings.chargeTime;
    return Math.min(maxMultiplier, heavyBaseMultiplier + perStep * this.steps(clock));
  }

  isFull(clock) {
    return this.charging && this.steps(clock) >= this.maxSteps;
  }

  cooldownRemaining(clock) {
    return Math.max(0, this.cooldownEndsAt - clock);
  }

  cooldownProgress(clock) {
    return 1 - Math.min(1, this.cooldownRemaining(clock) / this.settings.cooldown);
  }
}
