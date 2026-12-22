import { Comfort } from '../systems/Comfort.js';

export class LightningBolt {
  constructor(from, to, random, settings) {
    this.settings = settings;
    const { jag, splits, shapes, restrike } = settings;
    const main = restrike ? LightningBolt.path(from, to, random, jag, splits) : null;
    this.shapes = Array.from({ length: shapes }, () => this.createShape(from, to, random, main));
  }

  createShape(from, to, random, main) {
    const { jag, splits, branches } = this.settings;
    const trunk = main ?? LightningBolt.path(from, to, random, jag, splits);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const heading = Math.atan2(to.y - from.y, to.x - from.x);
    const limbs = Array.from({ length: branches.count }, () => {
      const start = trunk[random.int(1, trunk.length - 2)];
      const angle = heading + random.range(-branches.spread, branches.spread);
      const reach = length * random.range(branches.min, branches.max);
      return LightningBolt.path(start, { x: start.x + Math.cos(angle) * reach, y: start.y + Math.sin(angle) * reach }, random, jag, splits - 1);
    });
    return { trunk, limbs };
  }

  static path(from, to, random, jag, splits) {
    let points = [from, to];
    for (let split = 0; split < splits; split++) {
      const next = [points[0]];
      for (let index = 1; index < points.length; index++) {
        const a = points[index - 1];
        const b = points[index];
        const offset = random.range(-jag, jag);
        next.push({ x: (a.x + b.x) / 2 - (b.y - a.y) * offset, y: (a.y + b.y) / 2 + (b.x - a.x) * offset }, b);
      }
      points = next;
    }
    return points;
  }

  static strength(progress, restrike) {
    if (!restrike) return 1 - progress;
    const { at, low } = restrike;
    return progress < at ? 1 - (1 - low) * (progress / at) : 1 - (progress - at) / (1 - at);
  }

  render(ctx, age) {
    const { duration, flicker, lines, blur, limbWidth, restrike } = this.settings;
    if (age < 0 || age >= duration) return;
    const calm = Comfort.reduceFlashes;
    const beat = calm ? 0 : Math.floor(age / flicker);
    const { trunk, limbs } = this.shapes[beat % this.shapes.length];
    ctx.save();
    const strength = LightningBolt.strength(age / duration, calm ? null : restrike);
    const thin = 0.35 + 0.65 * strength;
    ctx.globalAlpha *= strength ** 0.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const line of lines) {
      ctx.strokeStyle = line.color;
      ctx.shadowColor = line.color;
      ctx.shadowBlur = line.glows ? blur : 0;
      this.stroke(ctx, trunk, line.width * thin);
      limbs.forEach((limb) => this.stroke(ctx, limb, line.width * limbWidth * thin));
    }
    ctx.restore();
  }

  stroke(ctx, points, width) {
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach((point) => ctx.lineTo(point.x, point.y));
    ctx.stroke();
  }
}
