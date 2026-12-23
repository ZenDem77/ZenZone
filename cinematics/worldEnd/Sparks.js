import { SeededRandom } from '../../render/SeededRandom.js';
import { LightningBolt } from '../../effects/LightningBolt.js';

const TAU = Math.PI * 2;

export class Sparks {
  constructor(seed, count) {
    const random = new SeededRandom(seed);
    this.seed = seed;
    this.bits = Array.from({ length: count }, () => ({ angle: random.range(0, TAU), reach: random.range(0.15, 1), phase: random.next(), speed: random.range(0.5, 1.3), size: random.range(0.4, 1), spin: random.range(-6, 6), sides: random.int(3, 5) }));
  }

  gather(ctx, x, y, { time, from, to, size, color, strength = 1, squeeze = 1 }) {
    ctx.save();
    ctx.fillStyle = color;
    for (const bit of this.bits) {
      const life = (time * bit.speed * 0.6 + bit.phase) % 1;
      const reach = from + (to - from) * life ** 1.5;
      ctx.globalAlpha = Math.sin(life * Math.PI) * strength;
      Sparks.shard(ctx, x + Math.cos(bit.angle) * reach * bit.reach * squeeze, y + Math.sin(bit.angle) * reach * bit.reach, size * bit.size * (0.5 + life), bit.spin * time, bit.sides);
    }
    ctx.restore();
  }

  burst(ctx, x, y, { share, reach, size, color, strength = 1 }) {
    if (share <= 0 || share >= 1) return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = (1 - share) * strength;
    for (const bit of this.bits) {
      const far = reach * bit.reach * (1 - (1 - share) ** 3);
      Sparks.shard(ctx, x + Math.cos(bit.angle) * far, y + Math.sin(bit.angle) * far, size * bit.size * (1 - share * 0.6), bit.spin * share, bit.sides);
    }
    ctx.restore();
  }

  static shard(ctx, x, y, size, turn, sides) {
    ctx.beginPath();
    for (let index = 0; index < sides; index++) {
      const angle = turn + (index / sides) * TAU;
      const reach = index % 2 ? size * 0.62 : size;
      ctx[index ? 'lineTo' : 'moveTo'](x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    ctx.closePath();
    ctx.fill();
  }

  bolt(ctx, from, to, { time, index = 0, every = 0.09, width = 4, jag = 0.2, splits = 5, colors = ['#7a4dff', '#cdb8ff', '#ffffff'], strength = 1 }) {
    const random = new SeededRandom(this.seed + index * 977 + Math.floor(time / every) * 131);
    const trunk = LightningBolt.path(from, to, random, jag, splits);
    const limbs = [0.3, 0.62].map((share) => {
      const start = trunk[Math.floor(trunk.length * share)];
      const angle = Math.atan2(to.y - from.y, to.x - from.x) + random.range(-0.9, 0.9);
      const reach = Math.hypot(to.x - from.x, to.y - from.y) * random.range(0.16, 0.34);
      return LightningBolt.path(start, { x: start.x + Math.cos(angle) * reach, y: start.y + Math.sin(angle) * reach }, random, jag, splits - 1);
    });
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    colors.forEach((color, layer) => {
      ctx.globalAlpha = strength * [0.4, 0.85, 1][layer];
      ctx.strokeStyle = color;
      ctx.lineWidth = width * [3.4, 1.6, 0.7][layer];
      [trunk, ...limbs].forEach((points, limb) => {
        ctx.beginPath();
        points.forEach((point) => ctx.lineTo(point.x, point.y));
        if (limb) ctx.lineWidth = width * [1.7, 0.8, 0.4][layer];
        ctx.stroke();
      });
    });
    ctx.restore();
  }
}
