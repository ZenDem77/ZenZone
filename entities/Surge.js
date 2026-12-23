export class Surge {
  constructor(enemy, settings) {
    this.enemy = enemy;
    this.settings = settings;
    this.left = settings.marks;
    this.struckAt = -Infinity;
  }

  strike(attackType) {
    this.struckAt = this.enemy.time;
    this.left = this.settings.strong.includes(attackType) ? 0 : Math.max(0, this.left - 1);
    return this.left === 0;
  }

  get age() {
    return this.enemy.time - this.enemy.windupStartedAt;
  }

  get progress() {
    return Math.min(1, Math.max(0, this.age / this.settings.windup));
  }

  get stillness() {
    const { windup, still } = this.settings;
    return still > 0 ? Math.min(1, Math.max(0, (this.age - windup) / still)) : 0;
  }
}
