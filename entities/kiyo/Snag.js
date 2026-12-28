import { KIYO_FEEL } from '../../data/kiyo/feel.js';

const UP = -Math.PI / 2;
const { crack, fall, settle, bounce } = KIYO_FEEL.snags;

export class Snag {
  constructor(lake, look) {
    const reach = lake.radiusAt(look.angle) - look.inset;
    Object.assign(this, { look, x: lake.x + Math.cos(look.angle) * reach, y: lake.y + Math.sin(look.angle) * reach, wait: null, age: 0 });
  }

  topple(wait) {
    this.wait ??= wait;
  }

  get down() {
    return Math.max(0, Math.min(1, (this.age - crack) / fall));
  }

  get angle() {
    const { look, age, down } = this;
    const start = UP + look.lean;
    const shiver = age > 0 && down === 0 ? Math.sin(age * 60) * 0.02 : 0;
    const after = Math.max(0, age - crack - fall);
    const hop = down === 1 ? bounce * Math.exp(-after / settle * 3) * Math.abs(Math.sin((after / settle) * Math.PI * 1.5)) : 0;
    return start + (look.way - start) * (down ** 2.6 - hop) + shiver;
  }

  get tip() {
    const { x, y, look, angle } = this;
    return { x: x + Math.cos(angle) * look.tall, y: y + Math.sin(angle) * look.tall };
  }

  update(dt, world) {
    if (this.wait === null) return;
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0) world.sound('snagCrack', { at: this });
      return;
    }
    const before = this.down;
    this.age += dt;
    if (before === 1 || this.down < 1) return;
    world.sound('snagFall', { at: this.tip });
    world.water.splash('heavy', this.tip, null);
    world.water.splash('fall', { x: (this.x + this.tip.x) / 2, y: (this.y + this.tip.y) / 2 }, null);
  }
}
