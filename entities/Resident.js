import { CONFIG } from '../data/config.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { EnemyActivity } from '../ai/EnemyActivity.js';
import { EnemyBrain } from '../ai/EnemyBrain.js';

export class Resident {
  constructor(spec, settlement) {
    this.id = spec.id;
    this.spec = spec;
    this.name = spec.name;
    this.settlement = settlement;
    this.radius = RESIDENT_RULES.radius * (spec.size ?? 1);
    this.x = settlement.x + spec.x;
    this.y = settlement.y + spec.y;
    this.home = { x: this.x, y: this.y };
    this.route = (spec.route ?? []).map(([x, y]) => ({ x: settlement.x + x, y: settlement.y + y }));
    this.stop = 0;
    this.path = null;
    this.angle = spec.facing;
    this.activity = new EnemyActivity(spec.activity, spec.facing);
    this.restLeft = Resident.rest();
    this.stride = 0;
    this.walking = false;
  }

  static rest() {
    const [min, max] = RESIDENT_RULES.rest;
    return min + Math.random() * (max - min);
  }

  voice(sound, world) {
    world.sound(sound, { at: this });
  }

  face(point, dt) {
    this.angle = EnemyBrain.rotateToward(this.angle, Math.atan2(point.y - this.y, point.x - this.x), RESIDENT_RULES.turnRate * dt);
  }

  update(dt, world, listening) {
    this.walking = false;
    if (listening) {
      this.activity.age += dt;
      this.face(world.player, dt);
    } else if (this.path) this.walk(dt, world);
    else {
      this.activity.update(dt, this, world);
      this.restLeft -= dt;
      if (this.restLeft <= 0) this.leave(world);
    }
    this.makeRoom(world);
  }

  leave(world) {
    this.restLeft = Resident.rest();
    const settled = Math.hypot(this.home.x - this.x, this.home.y - this.y) <= this.radius;
    if (this.route.length === 0 && settled) return;
    if (this.route.length > 0) this.stop = (this.stop + 1) % this.route.length;
    const goal = this.route[this.stop] ?? this.home;
    const paths = world.footpaths;
    this.path = paths.clearPath(this, goal, this.radius) ? [goal] : paths.findPath(this, goal, this.radius);
  }

  walk(dt, world) {
    const [next] = this.path;
    const distance = next ? Math.hypot(next.x - this.x, next.y - this.y) : 0;
    if (distance <= RESIDENT_RULES.arrive) {
      this.path.shift();
      if (this.path.length > 0) return;
      this.path = null;
      this.activity.facing = this.route.length > 0 ? this.angle : this.spec.facing;
      return;
    }
    this.walking = true;
    this.stride += dt;
    this.stuckFor = this.lastDistance !== undefined && distance > this.lastDistance - CONFIG.loop.timeEpsilon ? (this.stuckFor ?? 0) + dt : 0;
    this.lastDistance = distance;
    if (this.stuckFor > 1) {
      this.path = null;
      this.stuckFor = 0;
      return;
    }
    const step = Math.min(RESIDENT_RULES.speed * dt, distance);
    this.face(next, dt);
    this.x += ((next.x - this.x) / distance) * step;
    this.y += ((next.y - this.y) / distance) * step;
    world.map.resolveCircle(this);
  }

  makeRoom(world) {
    const { player } = world;
    const dx = this.x - player.x;
    const dy = this.y - player.y;
    const distance = Math.hypot(dx, dy);
    const overlap = this.radius + player.radius + RESIDENT_RULES.personalSpace - distance;
    if (overlap <= 0) return;
    this.x += (distance === 0 ? 1 : dx / distance) * overlap;
    this.y += (distance === 0 ? 0 : dy / distance) * overlap;
    world.map.resolveCircle(this);
  }
}
