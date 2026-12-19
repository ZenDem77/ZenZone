import { CONFIG } from '../../data/config.js';
import { Random } from '../../systems/Random.js';

const DEGREES = Math.PI / 180;

export class FlankBehavior {
  constructor(brain) {
    this.brain = brain;
    this.name = 'flank';
    this.goal = 0;
    this.radius = 0;
    this.endsAt = 0;
    this.settings = null;
  }

  enter(settings) {
    const { brain } = this;
    const { enemy } = brain;
    const seen = brain.perceived();
    const bearing = Math.atan2(enemy.y - seen.y, enemy.x - seen.x);
    const side = Random.next() < 0.5 ? 1 : -1;
    const [min, max] = settings.radius;
    this.settings = settings;
    this.goal = bearing + side * settings.angleDegrees * DEGREES;
    this.radius = Math.min(max, Math.max(min, Math.hypot(enemy.x - seen.x, enemy.y - seen.y)));
    this.endsAt = enemy.time + settings.maxTime;
  }

  update(dt, seen, distance, world) {
    const { brain, settings } = this;
    const { enemy } = brain;
    brain.mode = this.name;
    if (enemy.time >= this.endsAt - CONFIG.loop.timeEpsilon) return true;
    const bearing = Math.atan2(enemy.y - seen.y, enemy.x - seen.x);
    const remaining = brain.constructor.angleDiff(this.goal, bearing);
    if (Math.abs(remaining) <= settings.toleranceDegrees * DEGREES) return true;
    const next = bearing + Math.sign(remaining) * Math.min(Math.abs(remaining), settings.lookaheadDegrees * DEGREES);
    const point = { x: seen.x + Math.cos(next) * this.radius, y: seen.y + Math.sin(next) * this.radius };
    brain.travelTo(point, brain.chaseSpeed(world), dt, world, { avoidPonds: true });
    return false;
  }
}
