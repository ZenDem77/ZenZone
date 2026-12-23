import { CONFIG } from '../data/config.js';

export class Surge {
  constructor(enemy) {
    this.enemy = enemy;
    this.left = Surge.settings.marks;
    this.struckAt = -Infinity;
  }

  static get settings() {
    return CONFIG.combat.blue;
  }

  strike(attackType) {
    this.struckAt = this.enemy.time;
    this.left = Surge.settings.strong.includes(attackType) ? 0 : Math.max(0, this.left - 1);
    return this.left === 0;
  }

  get progress() {
    const { windupStartedAt, hitAt, time } = this.enemy;
    return Math.min(1, Math.max(0, (time - windupStartedAt) / (hitAt - windupStartedAt)));
  }
}
