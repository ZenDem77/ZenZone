import { BODY_CUT } from '../../data/katana/slashes.js';

export class BodySplit {
  constructor(enemy, angle, { wait = 0, strength = 1 } = {}) {
    this.enemy = enemy;
    this.angle = angle;
    this.strength = strength;
    this.age = -wait;
    enemy.split = this;
  }

  get alive() {
    const { open, hold, close } = BODY_CUT;
    const alive = this.enemy.alive && this.enemy.split === this && this.age < open + hold + close;
    if (!alive && this.enemy.split === this) this.enemy.split = null;
    return alive;
  }

  update(realDt) {
    this.age += realDt;
  }

  get slip() {
    const { open, hold, close, slip } = BODY_CUT;
    if (this.age <= 0) return 0;
    const opened = Math.min(1, this.age / open);
    const closed = Math.min(1, Math.max(0, (this.age - open - hold) / close));
    return slip * this.strength * (1 - (1 - opened) ** 2) * (1 - closed * closed * (3 - 2 * closed));
  }

  paintBody(ctx, { x, y }, radius, paint) {
    const { slip } = this;
    if (slip <= 0.05) {
      paint();
      return;
    }
    const size = radius * 2.4;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(this.angle);
      ctx.translate(slip * side, slip * 0.32 * side);
      ctx.beginPath();
      ctx.rect(-size, side < 0 ? -size : 0, size * 2, size);
      ctx.clip();
      ctx.rotate(-this.angle);
      ctx.translate(-x, -y);
      paint();
      ctx.restore();
    }
  }
}
