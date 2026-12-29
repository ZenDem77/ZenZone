import { BAIT } from '../data/usableItems.js';
import { EnemyActivity } from './EnemyActivity.js';

export class Meal {
  constructor(enemy, meat, angle, wait) {
    const reach = enemy.radius + BAIT.seat.gap;
    this.meat = meat;
    this.seat = { x: meat.x + Math.cos(angle) * reach, y: meat.y + Math.sin(angle) * reach };
    this.before = enemy.activity;
    this.hp = enemy.hp;
    this.wait = wait;
    this.crowded = 0;
    this.eating = false;
    enemy.state = 'idle';
    enemy.activity = new EnemyActivity('sniff', this.toward(enemy));
    enemy.meal = this;
  }

  toward({ x, y }) {
    return Math.atan2(this.meat.y - y, this.meat.x - x);
  }

  update(dt, enemy, world) {
    if (!this.eating) this.approach(dt, enemy, world);
    enemy.activity.facing = this.toward(enemy);
    enemy.activity.update(dt, enemy, world);
  }

  approach(dt, enemy, world) {
    this.wait -= dt;
    if (this.wait > 0) return;
    const { near, crowded, patience } = BAIT.seat;
    const { brain } = enemy;
    brain.travelTo(this.seat, brain.moveSpeed(world, BAIT.walk), dt, world, { avoidPonds: true });
    const away = Math.hypot(this.seat.x - enemy.x, this.seat.y - enemy.y);
    this.crowded = away <= crowded ? this.crowded + dt : 0;
    if (away > near && this.crowded < patience) return;
    this.eating = true;
    enemy.activity = new EnemyActivity('eat', this.toward(enemy));
  }

  disturbedBy(enemy) {
    const hurt = enemy.hp < this.hp;
    this.hp = enemy.hp;
    return hurt || !enemy.alive || !['idle', 'returning'].includes(enemy.state);
  }

  end(enemy) {
    enemy.meal = null;
    enemy.activity = this.before;
  }
}
