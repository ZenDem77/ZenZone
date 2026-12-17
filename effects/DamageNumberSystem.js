import { CONFIG } from '../data/config.js';
import { DamageNumber } from './DamageNumber.js';

export class DamageNumberSystem {
  constructor(camera) {
    this.camera = camera;
    this.numbers = [];
  }

  get settings() {
    return CONFIG.damageNumbers;
  }

  clear() {
    this.numbers = [];
  }

  styleFor(attacker, target, attackType, player) {
    const { styles } = this.settings;
    if (attacker === player) return styles[attackType === 'normal' ? 'playerHit' : attackType] ?? styles.playerHit;
    if (target === player) return styles[attackType] ?? styles.normal;
    return styles[attackType === 'normal' ? 'playerHit' : attackType] ?? styles.playerHit;
  }

  spawn({ attacker, target, amount, attackType, player }) {
    const settings = this.settings;
    const style = this.styleFor(attacker, target, attackType, player);
    const value = Math.max(settings.minimum, Math.round(amount));
    const ratio = target.maxHp > 0 ? Math.min(amount / target.maxHp, settings.maxSizeBonus) : 0;
    const killed = target.hp <= 0;
    const size = style.size * (1 + ratio) * (killed ? settings.killMultiplier : 1);
    const recent = this.numbers.filter((number) => number.target === target && number.age < settings.stackWindow).length;
    const level = Math.min(recent, settings.stackLevels);
    const x = target.x + (Math.random() * 2 - 1) * settings.spawnJitter;
    const y = target.y - target.radius - settings.spawnOffset - level * settings.stackSpacing;
    if (!this.isOnScreen(x, y, size)) return;
    this.numbers.push(new DamageNumber({
      target,
      x,
      y,
      value,
      style,
      size,
      drift: (Math.random() * 2 - 1) * settings.drift,
    }));
    if (this.numbers.length > settings.maxActive) this.numbers.splice(0, this.numbers.length - settings.maxActive);
  }

  isOnScreen(x, y, size) {
    const view = this.camera.visibleBounds();
    return x + size > view.left && x - size < view.right && y + size > view.top && y - size - this.settings.rise < view.bottom;
  }

  update(realDt) {
    this.numbers.forEach((number) => number.update(realDt));
    this.numbers = this.numbers.filter((number) => number.alive);
  }

  render(ctx) {
    this.numbers.forEach((number) => number.render(ctx));
  }
}
