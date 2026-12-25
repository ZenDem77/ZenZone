import { LAND_SHOT } from '../../../data/worldEnd/landShot.js';

const TAU = Math.PI * 2;

export class AirRing {
  copyOf({ width, height }) {
    this.copy ??= document.createElement('canvas');
    if (this.copy.width !== width || this.copy.height !== height) Object.assign(this.copy, { width, height });
    return this.copy;
  }

  render(ctx, { x, y }, age, force) {
    const { life, from, speed, wide, bands, push } = LAND_SHOT.ring;
    if (age <= 0 || age >= life) return;
    const { a, b, c, d, e, f } = ctx.getTransform();
    const scale = Math.hypot(a, b);
    const [cx, cy] = [a * x + c * y + e, b * x + d * y + f];
    const copy = this.copyOf(ctx.canvas);
    copy.getContext('2d').drawImage(ctx.canvas, 0, 0);
    const fade = (1 - age / life) * force;
    for (let band = 0; band < bands; band++) {
      const near = (from + speed * age + band * wide) * scale;
      const grow = 1 + push * fade * Math.sin(((band + 0.5) / bands) * Math.PI);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.arc(cx, cy, near + wide * scale, 0, TAU);
      ctx.arc(cx, cy, near, 0, TAU, true);
      ctx.clip('evenodd');
      ctx.translate(cx, cy);
      ctx.scale(grow, grow);
      ctx.drawImage(copy, -cx, -cy);
      ctx.restore();
    }
  }
}
