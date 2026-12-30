import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { TargetLock } from '../../systems/TargetLock.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { CloneBody } from './CloneBody.js';
import { Footwork } from './Footwork.js';

export class Clone {
  constructor(player, settings, { x, y }, { side, target = null, clock }) {
    this.player = player;
    this.settings = settings;
    this.side = side;
    this.x = x;
    this.y = y;
    this.radius = player.radius;
    this.angle = player.aimAngle;
    this.velocity = { x: 0, y: 0 };
    this.alive = true;
    this.target = null;
    this.bearing = 0;
    this.strikeAt = clock + settings.every;
    this.struckAt = -Infinity;
    if (target) this.take(target);
    this.swung = false;
    this.crossing = false;
    this.body = new CloneBody(this, clock);
  }

  take(target) {
    this.target = target;
    this.bearing = Footwork.front(this.player, target) + (this.side * this.settings.side * Math.PI) / 180;
  }

  choose(world) {
    const { target, settings } = this;
    if (target && TargetLock.canTake(target) && world.enemies.includes(target)) return;
    this.target = null;
    const near = world.enemies.filter((enemy) => TargetLock.canTake(enemy) && TargetLock.gap(this, enemy) <= settings.reach);
    if (near.length > 0) this.take(near.reduce((best, enemy) => (TargetLock.gap(this, enemy) < TargetLock.gap(this, best) ? enemy : best)));
  }

  walk(step, world) {
    const { target, bearing, settings } = this;
    this.velocity = { x: 0, y: 0 };
    if (!target || step <= 0) return;
    const reach = Footwork.standoff(this, target);
    const goal = { x: target.x + Math.cos(bearing) * reach, y: target.y + Math.sin(bearing) * reach };
    const distance = Math.hypot(goal.x - this.x, goal.y - this.y);
    const from = { x: this.x, y: this.y };
    if (distance > 0) {
      const share = Math.min(1, (settings.speed * step) / distance);
      this.x += (goal.x - this.x) * share;
      this.y += (goal.y - this.y) * share;
      world.map.resolveCircle(this);
    }
    this.velocity = { x: (this.x - from.x) / step, y: (this.y - from.y) / step };
    this.angle = Math.atan2(target.y - this.y, target.x - this.x);
  }

  face(target) {
    this.angle = Math.atan2(target.y - this.y, target.x - this.x);
  }

  arrive(clock) {
    const { target } = this;
    this.swung = false;
    this.strikeAt = Math.max(this.strikeAt, clock + CloneBody.lead);
    if (!target) return;
    this.bearing = Footwork.front(this, target);
    this.face(target);
  }

  reaches(target) {
    return Boolean(target) && TargetLock.gap(this, target) <= this.radius + this.settings.strikeReach;
  }

  strike(clock, world) {
    const { player, target, settings } = this;
    this.struckAt = clock;
    if (!this.reaches(target)) return;
    DaggerArt.cloneCut(player, this, world);
    CombatSystem.resolveHit(player, target, { attackType: 'burst', clock, world, multiplier: settings.share, direction: CombatSystem.directionBetween(this, target) });
  }

  update(step, clock, world) {
    if (this.crossing) {
      this.velocity = { x: 0, y: 0 };
      this.body.live(clock);
      return;
    }
    this.choose(world);
    this.walk(step, world);
    if (!this.swung && clock >= this.strikeAt - CloneBody.lead - CONFIG.loop.timeEpsilon && this.reaches(this.target)) {
      this.swung = true;
      this.body.swing(clock);
    }
    this.body.live(clock);
    if (clock < this.strikeAt - CONFIG.loop.timeEpsilon) return;
    this.strikeAt += this.settings.every;
    this.swung = false;
    this.strike(clock, world);
  }
}
