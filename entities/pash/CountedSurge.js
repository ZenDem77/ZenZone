import { Surge } from '../Surge.js';

export class CountedSurge extends Surge {
  constructor(enemy, settings) {
    super(enemy, settings);
    this.countedAt = {};
  }

  strike(attackType, countsAs = attackType) {
    if (this.settings.strong.includes(attackType)) return super.strike(attackType);
    const { worth, apart } = this.settings;
    const { time } = this.enemy;
    if (!worth[countsAs] || time < (this.countedAt[countsAs] ?? -Infinity) + (apart[countsAs] ?? 0)) return false;
    this.countedAt[countsAs] = time;
    this.struckAt = time;
    this.left = Math.max(0, this.left - worth[countsAs]);
    return this.left === 0;
  }
}
