import { CONFIG } from '../../data/config.js';
import { WhirlpoolArt } from '../../effects/mage/WhirlpoolArt.js';
import { ClassSkill } from './ClassSkill.js';

export class Undertow extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.pool = null;
  }

  aimShape(world) {
    const { castRange, radius } = this.settings;
    return { ...this.player.castPoint(castRange, world), radius };
  }

  activate(clock, world) {
    const { player, settings } = this;
    this.open({ ...player.castPoint(settings.castRange, world), done: 0 }, clock, settings.duration);
    world.effects.ring(player.x, player.y, settings.color, settings.ring);
    world.sound('undertow', { at: this.pool });
  }

  open({ x, y, done }, clock, left) {
    this.pool = { x, y, done, startedAt: clock + left - this.settings.duration, art: new WhirlpoolArt(this.settings) };
  }

  get interval() {
    return this.settings.duration / this.settings.ticks;
  }

  update(dt, clock, world) {
    const { pool, settings } = this;
    if (!pool) return;
    const age = clock - pool.startedAt;
    if (age <= settings.duration + CONFIG.loop.timeEpsilon) this.pull(dt, world);
    while (pool.done < settings.ticks && age >= (pool.done + 1) * this.interval - CONFIG.loop.timeEpsilon) this.soak(clock, world);
    if (age > settings.duration + settings.close) this.reset();
  }

  soak(clock, world) {
    const { pool, settings } = this;
    pool.done++;
    const last = pool.done === settings.ticks;
    this.enemiesWithin(world, pool, settings.radius).forEach((enemy) => {
      if (this.strike(enemy, settings.totalMultiplier / settings.ticks, clock, world)) this.player.elements.add(enemy, last ? settings.stacks : 1, world);
    });
    if (last) world.effects.ring(pool.x, pool.y, settings.color, settings.endRing);
    world.sound(last ? 'undertowEnd' : 'undertowTurn', { at: pool, pitch: 1 + 0.06 * pool.done });
  }

  static drifts(enemy) {
    return enemy.controlShare >= 1 && !enemy.intangible && !enemy.lungeStart && !enemy.knockback;
  }

  pull(dt, world) {
    const { pool } = this;
    const { radius, pullSpeed, keepDistance } = this.settings;
    this.enemiesWithin(world, pool, radius).filter(Undertow.drifts).forEach((enemy) => {
      const dx = pool.x - enemy.x;
      const dy = pool.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      const step = Math.min(pullSpeed * dt, distance - keepDistance);
      if (step <= 0) return;
      const spot = { x: enemy.x + (dx / distance) * step, y: enemy.y + (dy / distance) * step };
      if (!world.map.blocksEntity({ ...spot, radius: enemy.radius })) Object.assign(enemy, spot);
    });
  }

  saveBuff(clock) {
    if (!this.pool) return null;
    const { x, y, startedAt, done } = this.pool;
    return { left: Math.max(0, startedAt + this.settings.duration - clock), place: { x, y, done } };
  }

  restoreBuff({ left, place }, clock) {
    const { ticks } = this.settings;
    if (left > 0 && ['x', 'y', 'done'].every((key) => key in place)) this.open({ ...place, done: Math.min(ticks, Math.max(0, Math.round(place.done))) }, clock, Math.min(left, this.settings.duration));
  }

  renderGround(ctx, clock) {
    if (this.pool) this.pool.art.render(ctx, this.pool, clock - this.pool.startedAt);
  }
}
