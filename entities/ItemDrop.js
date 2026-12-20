import { CONFIG } from '../data/config.js';
import { Random } from '../systems/Random.js';

export class ItemDrop {
  constructor(item, x, y, count = 1) {
    const { popSpread } = this.settings;
    const angle = Random.next() * Math.PI * 2;
    const distance = popSpread.min + Random.next() * (popSpread.max - popSpread.min);
    this.item = item;
    this.count = count;
    this.x = x;
    this.y = y;
    this.from = { x, y };
    this.to = { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
    this.radius = this.settings.size[item.kind];
    this.age = 0;
    this.height = 0;
    this.speed = 0;
    this.magnetized = false;
    this.collected = false;
    this.landed = false;
  }

  get settings() {
    return CONFIG.itemDrops;
  }

  get popping() {
    return this.age < this.settings.popDuration;
  }

  get alive() {
    return !this.collected && this.age < this.settings.lifetime;
  }

  get mergeable() {
    return this.alive && !this.magnetized && this.age >= this.settings.mergeDelay;
  }

  update(dt, map) {
    this.age += dt;
    if (this.popping) {
      const t = this.age / this.settings.popDuration;
      const eased = 1 - (1 - t) ** 3;
      this.x = this.from.x + (this.to.x - this.from.x) * eased;
      this.y = this.from.y + (this.to.y - this.from.y) * eased;
      this.height = this.hop(t);
      return;
    }
    this.height = 0;
    if (this.landed) return;
    this.landed = true;
    this.x = this.to.x;
    this.y = this.to.y;
    map.resolveCircle(this);
  }

  hop(t) {
    const { popHeight, bounceSplit, bounceHeight } = this.settings;
    const arc = (u) => 4 * u * (1 - u);
    if (t < bounceSplit) return popHeight * arc(t / bounceSplit);
    return popHeight * bounceHeight * arc((t - bounceSplit) / (1 - bounceSplit));
  }

  pullToward(target, dt) {
    const { magnetAcceleration, magnetMaxSpeed } = this.settings;
    this.speed = Math.min(this.speed + magnetAcceleration * dt, magnetMaxSpeed);
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const distance = Math.hypot(dx, dy);
    const step = Math.min(distance, this.speed * dt);
    if (distance > 0) {
      this.x += (dx / distance) * step;
      this.y += (dy / distance) * step;
    }
  }

  absorb(other) {
    this.count += other.count;
    this.age = Math.min(this.age, other.age);
    other.collected = true;
  }
}
