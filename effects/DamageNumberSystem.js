import { CONFIG } from '../data/config.js';
import { WholeNumber } from '../systems/WholeNumber.js';
import { DamageNumber } from './DamageNumber.js';

export class DamageNumberSystem {
  constructor(camera) {
    this.camera = camera;
    this.numbers = [];
    this.cuts = null;
    this.fan = null;
    this.isSecond = false;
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

  inCuts(cuts, strike) {
    this.cuts = cuts;
    const result = strike();
    this.cuts = null;
    return result;
  }

  fanned(fan, strike) {
    this.fan = fan;
    const result = strike();
    this.fan = null;
    return result;
  }

  seconded(strike) {
    this.isSecond = true;
    const result = strike();
    this.isSecond = false;
    return result;
  }

  addSecond({ target, x, value, style, size, y }) {
    const { lift, size: small } = this.settings.second;
    this.numbers.push(new DamageNumber({ target, x, y: y - style.size * lift, value, style, size: size * small, drift: 0 }));
  }

  addFanned({ target, value, style, size, y }) {
    const { spread, arch, lift, size: small } = this.settings.fan;
    const { index, count } = this.fan;
    const last = index === count - 1;
    const side = last ? 0 : (index % 2 ? 1 : -1) * Math.ceil((index + 1) / 2);
    const at = { x: target.x + side * spread, y: y - (last ? lift : 0) + Math.abs(side) * arch };
    this.numbers.push(new DamageNumber({ target, ...at, value, style, size: size * (last ? 1 : small), drift: side * 3 }));
  }

  addCuts({ target, amount, style, size, y }) {
    const { split, minimum } = this.settings;
    const { count, share } = this.cuts;
    const small = Math.max(minimum, Math.round(amount * share));
    for (let index = 0; index < count; index++) {
      const side = index - (count - 1) / 2;
      const x = target.x + side * split.spread;
      this.numbers.push(new DamageNumber({ target, x, y: y + Math.abs(side) * split.arch, value: small, style, size: style.size * split.size, drift: side * 4, wait: index * split.gap }));
    }
    this.numbers.push(new DamageNumber({ target, x: target.x, y: y - split.lift, value: Math.max(minimum, WholeNumber.up(amount) - small * count), style, size, drift: 0, wait: (count - 1) * split.gap + split.pause }));
  }

  spawn({ attacker, target, amount, attackType, player }) {
    const settings = this.settings;
    const style = this.styleFor(attacker, target, attackType, player);
    const value = Math.max(settings.minimum, WholeNumber.up(amount));
    const ratio = target.maxHp > 0 ? Math.min(amount / target.maxHp, settings.maxSizeBonus) : 0;
    const killed = target.hp <= 0;
    const size = style.size * (1 + ratio) * (killed ? settings.killMultiplier : 1);
    const recent = this.numbers.filter((number) => number.target === target && number.age < settings.stackWindow).length;
    const level = Math.min(recent, settings.stackLevels);
    const x = target.x + (Math.random() * 2 - 1) * settings.spawnJitter;
    const y = target.y - target.radius - settings.spawnOffset - (this.fan ? 0 : level * settings.stackSpacing);
    if (!this.isOnScreen(x, y, size)) return;
    if (this.fan && attacker === player) this.addFanned({ target, value, style, size, y });
    else if (this.isSecond && attacker === player) this.addSecond({ target, x, value, style, size, y });
    else if (this.cuts && attacker === player) this.addCuts({ target, amount, style, size, y });
    else this.numbers.push(new DamageNumber({ target, x, y, value, style, size, drift: (Math.random() * 2 - 1) * settings.drift }));
    if (this.numbers.length > settings.maxActive) this.numbers.splice(0, this.numbers.length - settings.maxActive);
  }

  refuse(target) {
    const { immune: { text, gap, top }, styles: { immune: style }, spawnOffset } = this.settings;
    if (this.numbers.some((number) => number.target === target && number.style === style && number.age < gap)) return;
    const y = Math.max(target.y - target.radius - spawnOffset, this.camera.visibleBounds().top + top);
    this.numbers.push(new DamageNumber({ target, x: target.x, y, value: text, style, size: style.size, drift: 0 }));
  }

  clearSpot(owner, target, { lift, half, clear, near, edge }) {
    const { spawnOffset, rise } = this.settings;
    const { left, right, top } = this.camera.visibleBounds();
    const beside = target.radius > 0 && Math.hypot(target.x - owner.x, target.y - owner.y) < near + target.radius;
    const above = Math.min(owner.y - owner.radius - lift, beside ? target.y - target.radius - spawnOffset - rise - clear : Infinity);
    const below = Math.max(owner.y + owner.radius, beside ? target.y + target.radius : -Infinity) + clear;
    return { x: Math.min(right - half, Math.max(left + half, owner.x)), y: above > top + edge ? above : below };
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
