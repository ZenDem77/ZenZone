import { CONFIG } from '../data/config.js';

export class HealSkill {
  constructor() {
    this.readyAt = -Infinity;
    this.endsAt = -Infinity;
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
  }

  cancel(clock) {
    this.endsAt = Math.min(this.endsAt, clock);
  }

  update(player, dt, clock) {
    if (!this.isActive(clock)) return;
    const { totalFraction, duration } = this.settings;
    player.heal(player.maxHp * totalFraction * Math.min(dt, this.endsAt - clock) / duration);
  }

  cooldownRemaining(clock) {
    return Math.max(0, this.readyAt - clock);
  }

  cooldownProgress(clock) {
    return 1 - this.cooldownRemaining(clock) / this.settings.cooldown;
  }
}
