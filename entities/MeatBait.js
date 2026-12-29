import { BAIT } from '../data/usableItems.js';
import { MeatRenderer } from '../render/MeatRenderer.js';

export class MeatBait {
  constructor(from, { x, y }) {
    this.from = { x: from.x, y: from.y };
    this.x = x;
    this.y = y;
    this.age = 0;
    this.eaten = 0;
    this.goneFor = null;
  }

  get landed() {
    return this.age >= BAIT.throw.time;
  }

  get rested() {
    return this.age - BAIT.throw.time;
  }

  get gone() {
    return this.goneFor !== null && this.goneFor >= BAIT.fade;
  }

  get left() {
    return Math.max(0, 1 - this.eaten / BAIT.eat);
  }

  update(dt) {
    this.age += dt;
    if (this.goneFor !== null) this.goneFor += dt;
  }

  remove() {
    this.goneFor ??= 0;
  }

  place() {
    const share = Math.min(1, this.age / BAIT.throw.time);
    return { x: this.from.x + (this.x - this.from.x) * share, y: this.from.y + (this.y - this.from.y) * share, height: BAIT.throw.height * 4 * share * (1 - share), turn: (1 - share) * 5 };
  }

  render(ctx) {
    ctx.save();
    if (this.goneFor !== null) ctx.globalAlpha *= Math.max(0, 1 - this.goneFor / BAIT.fade);
    MeatRenderer.render(ctx, this.place(), { left: this.left, time: this.age, smells: this.landed && this.goneFor === null });
    ctx.restore();
  }
}
