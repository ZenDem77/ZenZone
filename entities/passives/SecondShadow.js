import { CONFIG } from '../../data/config.js';
import { SnapshotSystem } from '../../systems/SnapshotSystem.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { Clone } from '../dagger/Clone.js';
import { DoubleBolt } from '../dagger/DoubleBolt.js';
import { ClassPassive } from './ClassPassive.js';

const EPSILON = CONFIG.loop.timeEpsilon;

export class SecondShadow extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.clones = [];
    this.answers = [];
    this.sentAt = -Infinity;
    this.until = -Infinity;
    this.readyAt = -Infinity;
    this.updatedAt = null;
    this.stunnedUntil = new WeakMap();
  }

  onDefense(clock, world) {
    this.send(clock, world);
  }

  damageDealt(target) {
    return this.player.ultimate?.bonusOn(target) ?? 1;
  }

  send(clock, world, { force = false } = {}) {
    if (!force && clock < this.readyAt - EPSILON) return false;
    const { rest, lasts, clones } = this.settings;
    const { player } = this;
    this.until = clock + lasts;
    this.readyAt = clock + rest;
    if (this.clones.length > 0) return true;
    this.sentAt = clock;
    this.clones = this.appear(Array(clones).fill(player.leftBehind(clock)), clock);
    DaggerArt.clones(player, this.clones.slice(0, 1), 'arrive', world);
    return true;
  }

  appear(places, clock) {
    const { player, settings } = this;
    return places.map((place, index) => new Clone(player, settings, place, { side: index % 2 ? -1 : 1, target: player.lock.target, clock }));
  }

  decoyFor(enemy) {
    const away = (clone) => Math.hypot(clone.x - enemy.x, clone.y - enemy.y);
    const near = this.clones.filter((clone) => away(clone) <= this.settings.reach);
    return near.reduce((best, clone) => (best && away(best) <= away(clone) ? best : clone), null);
  }

  answer(target, multiplier, clock) {
    if (this.clones.length === 0) return;
    const { after, travel, safe } = this.settings.echo;
    this.answers.push(new DoubleBolt(this, target, multiplier, clock));
    this.player.guard(clock, after + travel + safe);
  }

  updateAnswers(clock, world) {
    if (this.player.domain) this.dropAnswers();
    this.answers.forEach((answer) => answer.update(clock, world));
    this.answers = this.answers.filter(({ done }) => !done);
  }

  dropAnswers() {
    this.answers.forEach((answer) => answer.stop());
    this.answers = [];
  }

  get staring() {
    return this.answers.some(({ staring }) => staring);
  }

  get stares() {
    return this.answers.filter(({ staring }) => staring).flatMap(({ runs }) => runs.map(({ clone }) => clone));
  }

  update(clock, world) {
    this.updateAnswers(clock, world);
    const step = this.updatedAt === null ? 0 : Math.max(0, clock - this.updatedAt);
    this.updatedAt = clock;
    if (this.clones.length === 0) return;
    if (!this.player.alive || this.player.sheltered) {
      this.clear();
      return;
    }
    this.clones.forEach((clone) => clone.update(step, clock, world));
    if (world.enemies.some(({ fearless, aimedAt }) => fearless && this.clones.includes(aimedAt))) this.player.scroll?.onFooled();
    if (clock >= this.until - EPSILON && this.answers.length === 0) this.vanish(clock, world);
  }

  vanish(clock, world) {
    const { radius, stun, rest } = this.settings.vanish;
    for (const enemy of world.enemies) {
      if (!enemy.alive || enemy.intangible || enemy.surge || clock < (this.stunnedUntil.get(enemy) ?? -Infinity) - EPSILON) continue;
      if (!this.clones.some(({ x, y }) => Math.hypot(x - enemy.x, y - enemy.y) - enemy.radius <= radius)) continue;
      enemy.applyStagger(clock, stun);
      if (enemy.state === 'staggered') this.stunnedUntil.set(enemy, clock + rest);
    }
    DaggerArt.clones(this.player, this.clones, 'gone', world);
    this.clear();
  }

  clear() {
    this.clones.forEach((clone) => { clone.alive = false; });
    this.clones = [];
    this.dropAnswers();
  }

  reset() {
    this.clear();
  }

  detach() {
    this.clear();
  }

  status(clock) {
    const { lasts, rest, vanish } = this.settings;
    if (this.clones.length > 0) return StatusSystem.timed('secondShadow', this.until, lasts, clock, { radius: vanish.radius });
    return StatusSystem.timed('secondShadowRests', this.readyAt, rest, clock);
  }

  renderClones(ctx, clock) {
    this.clones.forEach((clone) => clone.body.render(ctx, clock));
  }

  save(clock) {
    return { left: SnapshotSystem.remaining(this.until, clock), rest: SnapshotSystem.remaining(this.readyAt, clock), places: this.clones.map(({ x, y }) => ({ x, y })) };
  }

  restore(data, clock) {
    const { lasts, rest, clones } = this.settings;
    const within = (value, most) => (SnapshotSystem.isNumber(value) ? Math.min(most, Math.max(0, value)) : 0);
    const places = (Array.isArray(data?.places) ? data.places : []).map((place) => SnapshotSystem.place(place)).filter(({ x, y }) => x !== undefined && y !== undefined).slice(0, clones);
    this.readyAt = clock + within(data?.rest, rest);
    this.until = clock + within(data?.left, lasts);
    this.clones = this.until > clock ? this.appear(places, clock) : [];
  }
}
