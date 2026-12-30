import { CONFIG } from '../../data/config.js';
import { DAGGER_SCENES } from '../../data/dagger/scenes.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { Easing } from '../Easing.js';

const TAU = Math.PI * 2;
const { glass: GLASS } = DAGGER_SCENES;

export class GlassBreak {
  constructor(center) {
    this.center = center;
    this.age = 0;
    this.picture = null;
    this.shards = this.cut(new SeededRandom(GLASS.seed), Smoothness.level > 1 ? GLASS.simple : GLASS);
  }

  cut(random, { sectors, rings }) {
    const corner = Array.from({ length: sectors }, (_, sector) => rings.map((ring) => {
      const angle = ((sector + random.range(-GLASS.lean, GLASS.lean)) / sectors) * TAU;
      const far = ring * random.range(1 - GLASS.jitter, 1 + GLASS.jitter);
      return { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
    }));
    return corner.flatMap((line, sector) => {
      const next = corner[(sector + 1) % sectors];
      return rings.slice(1).map((_, ring) => {
        const points = ring === 0 ? [line[0], line[1], next[1]] : [line[ring], line[ring + 1], next[ring + 1], next[ring]];
        return this.split(points, random).map((piece) => this.shardOf(piece, ring, random));
      }).flat();
    });
  }

  split(points, random) {
    if (points.length < 4 || random.range(0, 1) > GLASS.split) return [points];
    const [a, b, c, d] = points;
    return random.range(0, 1) < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
  }

  shardOf(points, ring, random) {
    const middle = { x: points.reduce((sum, { x }) => sum + x, 0) / points.length, y: points.reduce((sum, { y }) => sum + y, 0) / points.length };
    const angle = Math.atan2(middle.y, middle.x) + random.range(-0.3, 0.3);
    return { points, middle, angle, speed: random.range(...GLASS.speed), spin: random.range(-GLASS.spin, GLASS.spin), late: ring * GLASS.late + random.range(0, GLASS.late) };
  }

  take(picture) {
    this.picture = picture;
  }

  get done() {
    return this.age > GLASS.crack + GLASS.fly + GLASS.late * 5;
  }

  update(realDt) {
    if (this.picture) this.age += realDt;
  }

  render(ctx) {
    if (!this.picture || this.done) return;
    const { width, height } = CONFIG.canvas;
    ctx.save();
    ctx.translate(this.center.x, this.center.y);
    const alpha = ctx.globalAlpha;
    for (const shard of this.shards) {
      const age = Math.max(0, this.age - GLASS.crack - shard.late);
      const share = age / GLASS.fly;
      if (share >= 1) continue;
      const { points, middle, angle, speed, spin } = shard;
      const size = 1 - GLASS.shrink * share;
      ctx.save();
      ctx.translate(middle.x + Math.cos(angle) * speed * age, middle.y + Math.sin(angle) * speed * age + (GLASS.fall * age * age) / 2);
      ctx.rotate(spin * age);
      ctx.scale(size, size);
      ctx.translate(-middle.x, -middle.y);
      ctx.beginPath();
      points.forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.globalAlpha = alpha * (1 - Easing.in(share));
      ctx.save();
      ctx.clip();
      ctx.drawImage(this.picture, -this.center.x, -this.center.y, width, height);
      ctx.restore();
      this.renderEdge(ctx, alpha * (1 - share) * Math.min(1, this.age / GLASS.crack));
      ctx.restore();
    }
    ctx.restore();
  }

  renderEdge(ctx, alpha) {
    const { color, wide, opacity } = GLASS.edge;
    ctx.globalAlpha = alpha * (Comfort.reduceFlashes ? opacity * 0.4 : opacity);
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.stroke();
  }
}
