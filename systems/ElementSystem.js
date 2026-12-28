import { CONFIG } from '../data/config.js';
import { ELEMENTS } from '../data/mage/elements.js';
import { DamageSystem } from './DamageSystem.js';
import { TitleEffect } from './TitleEffect.js';

const KINDS = ['mark', 'burn', 'soak', 'ice'];

export class ElementSystem {
  constructor(player) {
    this.player = player;
    this.carriers = new Set();
  }

  get rules() {
    return ELEMENTS[this.player.heavy.settings.element];
  }

  owns({ kind }) {
    const { rules } = this;
    return kind === rules.kind || (kind === 'ice' && rules === ELEMENTS.water);
  }

  static stacks(enemy, kind) {
    return enemy.element?.kind === kind ? enemy.element.stacks : 0;
  }

  static fresh(kind, stacks, left) {
    return { kind, stacks, left, kept: 0, tick: 0, age: 0, heldUntil: null };
  }

  static chill(enemy) {
    const { slow } = ELEMENTS.water;
    if (enemy.element?.kind === ELEMENTS.water.kind) enemy.applySlow(slow * enemy.element.stacks, enemy.element.left);
  }

  static save(enemy) {
    const { element, iceRest = 0 } = enemy;
    if (!element && iceRest <= 0) return {};
    const held = element?.heldUntil ? Math.max(0, element.heldUntil - enemy.time) : 0;
    return { element: { kind: element?.kind ?? null, stacks: element?.stacks ?? 0, left: element?.left ?? 0, kept: element?.kept ?? 0, tick: element?.tick ?? 0, held, rest: iceRest } };
  }

  static load(enemy, data) {
    if (!data || typeof data !== 'object') return;
    const number = (value, most) => (Number.isFinite(value) ? Math.min(most, Math.max(0, value)) : 0);
    const { ice } = ELEMENTS.water;
    enemy.iceRest = number(data.rest, ice.bossWait * 2);
    const stacks = Math.floor(number(data.stacks, 3));
    const left = number(data.left, ice.bossWait);
    if (!KINDS.includes(data.kind) || stacks < 1 || left <= 0) return;
    enemy.element = { ...ElementSystem.fresh(data.kind, stacks, left), kept: number(data.kept, left), tick: number(data.tick, 1) };
    ElementSystem.chill(enemy);
    const held = number(data.held, left);
    if (held <= 0) return;
    enemy.startStun(held, 'ice');
    enemy.element.heldUntil = enemy.staggerEndsAt;
  }

  clear() {
    this.carriers.forEach((enemy) => { enemy.element = null; });
    this.carriers.clear();
  }

  update(dt, clock, world) {
    this.carriers.clear();
    for (const enemy of world.enemies) {
      if (enemy.iceRest > 0) enemy.iceRest = Math.max(0, enemy.iceRest - dt);
      if (enemy.element && !this.owns(enemy.element)) enemy.element = null;
      if (!enemy.alive || !enemy.element) continue;
      this.carriers.add(enemy);
      this.age(enemy, dt, clock, world);
    }
  }

  age(enemy, dt, clock, world) {
    const { element } = enemy;
    const { timeEpsilon } = CONFIG.loop;
    element.age += dt;
    element.left -= dt;
    element.kept = Math.max(0, element.kept - dt);
    if (element.kind === 'burn') this.burn(enemy, dt, clock, world);
    if (enemy.element !== element || element.left > timeEpsilon) return;
    enemy.element = null;
    if (element.kind === 'ice') world.sound('iceMelt', { at: enemy });
  }

  burn(enemy, dt, clock, world) {
    const { tick, colors } = ELEMENTS.fire;
    const { element } = enemy;
    element.tick += dt;
    if (element.tick < tick.every - CONFIG.loop.timeEpsilon) return;
    element.tick -= tick.every;
    if (enemy.sheltered || enemy.isInvincible?.(clock)) return;
    DamageSystem.deal(this.player, enemy, { attackType: 'burn', clock, world, multiplier: tick.damage * element.stacks });
    world.effects.sparks(enemy.x, enemy.y, colors.mid, tick.sparks);
    world.sound(tick.sound, { at: enemy });
  }

  add(enemy, stacks, world) {
    const { rules } = this;
    const { kind, max, time, sound, pitch } = rules;
    if (!enemy.alive || enemy.isBody || enemy.element?.kind === 'ice') return;
    const held = ElementSystem.stacks(enemy, kind);
    const total = Math.min(max, held + stacks);
    enemy.element = { ...(held > 0 ? enemy.element : ElementSystem.fresh(kind, 0, 0)), stacks: total, age: total > held ? 0 : enemy.element.age };
    enemy.element.left = Math.max(time, enemy.element.kept);
    this.carriers.add(enemy);
    ElementSystem.chill(enemy);
    world.sound(sound, { at: enemy, pitch: 1 + pitch * (total - 1) });
  }

  brand(enemy, seconds, world) {
    enemy.element = null;
    this.add(enemy, this.rules.max, world);
    if (enemy.element) Object.assign(enemy.element, { left: seconds, kept: seconds });
  }

  take(enemy) {
    const { element } = enemy;
    if (element?.kind !== this.rules.kind) return null;
    if (element.kept > 0) return element;
    enemy.element = null;
    if (this.rules.slow > 0) enemy.applySlow(0, 0);
    return element;
  }

  giveBack(enemy, element) {
    if (!element || !enemy.alive) return;
    enemy.element = element;
    ElementSystem.chill(enemy);
  }

  mayHold(enemy) {
    return !(enemy.iceRest > 0) && !enemy.surge;
  }

  freeze(enemy, stacks, seconds, clock, world, { always = false } = {}) {
    if (!enemy.alive) return;
    const { ice, max } = ELEMENTS.water;
    const length = (seconds * stacks) / max;
    enemy.element = ElementSystem.fresh('ice', stacks, length + ice.linger);
    this.carriers.add(enemy);
    if (always ? !enemy.surge : this.mayHold(enemy)) this.hold(enemy, length, clock);
    world.sound('iceClose', { at: enemy, pitch: 1.1 - 0.05 * stacks });
  }

  hold(enemy, length, clock) {
    const { bossShare, wait, bossWait } = ELEMENTS.water.ice;
    const boss = TitleEffect.isBoss(enemy);
    const share = boss ? Math.min(bossShare, enemy.controlShare) : enemy.controlShare;
    const already = enemy.state === 'staggered' ? enemy.staggerEndsAt : -Infinity;
    const endsAt = enemy.time + length * share;
    if (already >= endsAt) return;
    enemy.applyStagger(clock, length * share, { type: 'ice' });
    if (enemy.state !== 'staggered' || Math.abs(enemy.staggerEndsAt - endsAt) > CONFIG.loop.timeEpsilon) return;
    enemy.element.heldUntil = enemy.staggerEndsAt;
    enemy.iceRest = length * share + (boss ? bossWait : wait);
  }

  crack(enemy) {
    const { element } = enemy;
    if (element?.kind !== 'ice') return 0;
    enemy.element = null;
    if (element.heldUntil !== null && enemy.staggerEndsAt === element.heldUntil) {
      const { wait, bossWait } = ELEMENTS.water.ice;
      enemy.staggerEndsAt = enemy.time;
      enemy.iceRest = Math.min(enemy.iceRest, TitleEffect.isBoss(enemy) ? bossWait : wait);
    }
    return element.stacks / ELEMENTS.water.max;
  }
}
