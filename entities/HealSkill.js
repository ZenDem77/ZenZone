import { CONFIG } from '../data/config.js';

export class HealSkill {
  constructor() {
    this.readyAt = -Infinity;
    this.endsAt = -Infinity;
    this.glow = 0;
    this.broken = false;
  }

  get settings() {
    return CONFIG.heal;
  }

  isReady(clock) {
    return clock >= this.readyAt;
  }

  isActive(clock) {
    return clock < this.endsAt;
  }

  start(clock) {
    const { cooldown, duration } = this.settings;
    this.readyAt = clock + cooldown;
    this.endsAt = clock + duration;
    this.broken = false;
  }

  cancel(clock) {
    this.broken ||= this.isActive(clock);
    this.endsAt = Math.min(this.endsAt, clock);
  }

  update(player, dt, clock) {
    if (!this.isActive(clock)) return;
    const { totalFraction, duration } = this.settings;
    player.heal(player.maxHp * totalFraction * (player.title?.healScale() ?? 1) * Math.min(dt, this.endsAt - clock) / duration);
  }

  updateGlow(realDt, clock) {
    const step = realDt / CONFIG.regenGlow.fadeTime;
    this.glow = this.isActive(clock) ? Math.min(1, this.glow + step) : Math.max(0, this.glow - step);
  }

  cooldownRemaining(clock) {
    return Math.max(0, this.readyAt - clock);
  }

  cooldownProgress(clock) {
    return 1 - this.cooldownRemaining(clock) / this.settings.cooldown;
  }
}
