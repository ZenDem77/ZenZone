import { DRINK_ART } from '../../data/reaper/slashes.js';

export class VanishSmear {
  constructor(from, to, radius) {
    const { streaks, wide, strips } = DRINK_ART.smear;
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    this.angle = distance > 1 ? Math.atan2(to.y - from.y, to.x - from.x) : -Math.PI / 2;
    this.long = Math.max(radius * 2.6, distance);
    Object.assign(this, { x: from.x, y: from.y });
    this.age = 0;
    this.streaks = Array.from({ length: streaks }, (_, index) => ({ off: ((index + 0.5) / streaks - 0.5) * 2 * wide, thick: 3 + Math.random() * 7, from: Math.random() * 0.24, to: 0.62 + Math.random() * 0.38, bone: index % 3 === 1 }));
    this.strips = Array.from({ length: strips }, () => ({ at: Math.random() * 0.7, off: (Math.random() - 0.5) * wide * 2, vx: 20 + Math.random() * 90, vy: (Math.random() - 0.5) * 130, turn: Math.random() * 6, long: 8 + Math.random() * 10 }));
  }

  get alive() {
    return this.age < DRINK_ART.smear.life;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { life, color, light, strip } = DRINK_ART.smear;
    const share = this.age / life;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    for (const { off, thick, from, to, bone } of this.streaks) {
      const start = from + (to - from) * share ** 0.7;
      if (to - start < 0.03) continue;
      const half = thick * (1 - share) ** 0.8;
      ctx.globalAlpha = 1 - share ** 2;
      ctx.fillStyle = bone ? light : color;
      ctx.beginPath();
      ctx.moveTo(start * this.long, off);
      ctx.quadraticCurveTo((start * 0.7 + to * 0.3) * this.long, off * 0.7 - half, to * this.long, off * 0.12);
      ctx.quadraticCurveTo((start * 0.7 + to * 0.3) * this.long, off * 0.7 + half, start * this.long, off);
      ctx.fill();
    }
    ctx.strokeStyle = strip;
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = (1 - share) ** 0.8;
    for (const { at, off, vx, vy, turn, long } of this.strips) {
      ctx.save();
      ctx.translate(at * this.long + vx * this.age, off + vy * this.age);
      ctx.rotate(turn + this.age * 9);
      ctx.beginPath();
      ctx.moveTo(-long / 2, 0);
      ctx.quadraticCurveTo(0, 5, long / 2, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
