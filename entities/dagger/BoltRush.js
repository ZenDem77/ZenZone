import { CONFIG } from '../../data/config.js';
import { DAGGER_HEAVY } from '../../data/dagger/combat.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { TargetLock } from '../../systems/TargetLock.js';
import { Footwork } from './Footwork.js';

const EPSILON = CONFIG.loop.timeEpsilon;
const KINDS = [null, 'spark', 'surge', 'black'];

export class BoltRush {
  constructor(player, phase, multiplier, clock, world) {
    this.player = player;
    this.shape = player.heavy.settings.phases[phase];
    this.phase = phase;
    this.still = player.domain !== null;
    this.safe = Boolean(this.shape.eye);
    this.waits = this.safe;
    this.begun = false;
    this.startedAt = clock;
    this.share = multiplier / this.shape.hits;
    this.left = this.shape.hits;
    this.target = player.lock.target;
    this.aimless = !this.pick();
    this.cross(clock, world);
  }

  get length() {
    return this.shape.hits * this.shape.travel;
  }

  static within(player, { reach }, enemy) {
    return Boolean(enemy) && TargetLock.canTake(enemy) && TargetLock.gap(player, enemy) <= player.radius + reach;
  }

  static through(body, target, left) {
    const turn = (DAGGER_HEAVY.turn * Math.PI) / 180;
    return Footwork.front(body, target) + Math.PI + (left % 2 === 0 ? turn : 0);
  }

  static landing(body, target, left, { reach, empty }, world) {
    if (!target) return Footwork.ahead(body, body.aimAngle, empty, world);
    return Footwork.land(body, target, BoltRush.through(body, target, left), world) ?? Footwork.toward(body, target, reach, world);
  }

  static route(player, phase, world) {
    const shape = player.heavy.settings.phases[phase];
    const { target } = player.lock;
    const reached = BoltRush.within(player, shape, target) ? target : null;
    const points = [{ x: player.x, y: player.y }];
    for (let left = shape.hits; left > 0; left--) {
      points.push(BoltRush.landing({ ...points.at(-1), radius: player.radius, aimAngle: player.aimAngle }, reached, left, shape, world));
    }
    return { points, target: reached };
  }

  reaches(enemy) {
    if (this.still) return Boolean(enemy) && TargetLock.canTake(enemy);
    return BoltRush.within(this.player, this.shape, enemy);
  }

  pick() {
    if (this.aimless) return null;
    if (!this.reaches(this.target)) this.target = this.reaches(this.player.lock.target) ? this.player.lock.target : null;
    return this.target;
  }

  goal(world) {
    return BoltRush.landing(this.player, this.pick(), this.left, this.shape, world);
  }

  lane() {
    const target = this.pick() ?? this.player;
    const angle = target === this.player ? this.player.aimAngle : BoltRush.through(this.player, target, this.left);
    const reach = Footwork.standoff(this.player, target);
    const side = { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
    return { from: { x: target.x - side.x, y: target.y - side.y }, to: { x: target.x + side.x, y: target.y + side.y } };
  }

  cross(clock, world) {
    const { player, shape } = this;
    this.landsAt = clock + shape.travel;
    if (this.still) {
      Object.assign(this, this.lane());
      return;
    }
    const goal = this.goal(world);
    this.from = { x: player.x, y: player.y };
    this.to = player;
    player.body.play('flash', clock, Math.atan2(goal.y - player.y, goal.x - player.x));
    DaggerArt.trail(player, player, goal, shape.travel, world);
    player.glide(goal, shape.travel, clock);
  }

  leave(world) {
    if (!this.begun) this.begin(world);
    this.still = true;
    Object.assign(this, this.lane());
  }

  end(clock) {
    const { player, target } = this;
    if (player.leftRush === this) {
      player.leftRush = null;
      return;
    }
    player.rush = null;
    if (!this.still) player.body.play('land', clock, target ? Math.atan2(target.y - player.y, target.x - player.x) : player.aimAngle);
  }

  update(clock, world) {
    if (!this.begun && clock > this.startedAt + EPSILON) this.begin(world);
    if (clock < this.landsAt - EPSILON) return;
    this.strike(clock, world);
    this.left--;
    if (this.left === 0) this.end(clock);
    else this.cross(clock, world);
  }

  begin(world) {
    this.begun = true;
    this.waits = false;
    world.sound(this.shape.sound);
  }

  strike(clock, world) {
    const { player, from, to, target, share } = this;
    DaggerArt.crossing(player, this, KINDS[this.phase], world);
    if (target) DaggerArt.cuts(player, 'cross', { target, angle: DaggerArt.toward(from, to) }, world);
    if (this.left === 1) DaggerArt.feelHeavy(player, this.phase, world);
    if (this.shape.answered && target && !player.domain) player.passive?.answer(target, share, clock);
    const way = { x: to.x - from.x, y: to.y - from.y };
    const angle = Math.atan2(way.y, way.x);
    const lane = { length: Math.hypot(way.x, way.y), width: player.radius * 2 };
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const passed = world.enemies.filter((enemy) => enemy !== target && enemy.alive && CombatSystem.circleInLane(from, angle, lane, enemy));
    const struck = target && TargetLock.canTake(target) ? [target] : [];
    for (const enemy of CombatSystem.apart([...struck, ...passed])) {
      const { outcome } = CombatSystem.resolveHit(player, enemy, { attackType: 'heavy', clock, world, multiplier: share * (enemy === target || enemy.isBody ? 1 : DAGGER_HEAVY.others), direction });
      if (enemy === target && outcome === 'hit') player.scroll?.onBolt(this.phase);
    }
  }
}
