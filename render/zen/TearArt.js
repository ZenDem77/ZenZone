import { Easing } from '../../cinematics/Easing.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { STYLE_ART } from '../../data/zenStyle.js';
import { SeededRandom } from '../SeededRandom.js';
import { RiftSpace } from './RiftSpace.js';
import { ShardBurst } from './ShardBurst.js';

const { tear: TEAR } = STYLE_ART;

export class TearArt {
  static point(tear, share, across) {
    if (tear.length > 0) return [tear.length * share, across];
    const angle = (share - 0.5) * ((tear.arcDegrees * Math.PI) / 180);
    return [Math.cos(angle) * (tear.radius + across), Math.sin(angle) * (tear.radius + across)];
  }

  static seedOf({ windupStartedAt }) {
    return Math.floor(windupStartedAt * 60) + 1;
  }

  static crack(ctx, boss, tear, progress) {
    const random = new SeededRandom(TearArt.seedOf(boss));
    const { jag, ink, line } = TEAR.crack;
    const reach = Easing.out(Easing.clamp01(progress / 0.6));
    const from = tear.length > 0 ? 0 : 0.5 - reach / 2;
    const to = tear.length > 0 ? reach : 0.5 + reach / 2;
    const points = Array.from({ length: TEAR.steps + 1 }, (_, index) => TearArt.point(tear, from + ((to - from) * index) / TEAR.steps, random.range(-jag, jag)));
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(boss.angle);
    ctx.lineJoin = 'round';
    ctx.globalAlpha *= 0.4 + 0.6 * progress;
    for (const [color, width] of [[ZEN_COLORS.ink, ink], [ZEN_COLORS.pale, line]]) {
      ctx.beginPath();
      points.forEach((point) => ctx.lineTo(...point));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.restore();
  }

  static trace(ctx, tear, wide) {
    const random = new SeededRandom(tear.seed);
    const steps = TEAR.steps;
    const jags = Array.from({ length: (steps + 1) * 2 }, () => random.range(-1, 1) * TEAR.jag);
    const half = (index) => (tear.width / 2) * wide * Math.sin(Math.PI * Math.min(1, Math.max(0, index / steps))) ** 0.22;
    ctx.beginPath();
    for (let index = 0; index <= steps; index++) ctx.lineTo(...TearArt.point(tear, index / steps, -half(index) + jags[index] * Math.min(1, wide * 1.4)));
    for (let index = steps; index >= 0; index--) ctx.lineTo(...TearArt.point(tear, index / steps, half(index) + jags[steps + 1 + index] * Math.min(1, wide * 1.4)));
    ctx.closePath();
  }

  static box({ length, width, radius }) {
    return length > 0 ? { x: 0, y: -width, width: length, height: width * 2 } : { x: -radius - width, y: -radius - width, width: (radius + width) * 2, height: (radius + width) * 2 };
  }

  static open(ctx, tear) {
    const { delay } = tear;
    const age = tear.age - TEAR.after;
    if (age <= 0) {
      TearArt.crack(ctx, tear.owner, tear, 1);
      return;
    }
    const left = delay - tear.age;
    const closing = Easing.clamp01(1 - left / TEAR.warn);
    const wide = TEAR.slit * Easing.out(Easing.clamp01(age / TEAR.opens));
    ctx.save();
    ctx.translate(tear.x, tear.y);
    ctx.rotate(tear.angle);
    ctx.lineJoin = 'round';
    TearArt.trace(ctx, tear, wide);
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 11;
    ctx.stroke();
    RiftSpace.fill(ctx, TearArt.box(tear), tear.seed, age);
    TearArt.trace(ctx, tear, wide);
    ctx.strokeStyle = closing > 0 ? '#ffffff' : ZEN_COLORS.pale;
    ctx.lineWidth = 3.5 + 3 * closing;
    ctx.stroke();
    ctx.restore();
  }

  static snap(ctx, tear, progress) {
    const shut = 1 - Easing.out(Easing.clamp01(progress * 2.4));
    ctx.save();
    ctx.globalAlpha *= 1 - progress ** 2;
    ctx.lineCap = 'round';
    for (const [color, width] of [[ZEN_COLORS.edge, TEAR.snap], ['#ffffff', TEAR.snap * 0.45]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.5, width * shut);
      ctx.beginPath();
      for (let index = 0; index <= TEAR.steps; index++) ctx.lineTo(...TearArt.point(tear, index / TEAR.steps, 0));
      ctx.stroke();
    }
    ctx.restore();
    const { count, reach, size } = TEAR.shards;
    for (const share of [0.22, 0.5, 0.78]) {
      const [x, y] = TearArt.point(tear, share, 0);
      ShardBurst.render(ctx, x, y, progress, { count: Math.ceil(count / 3), reach, size, colors: [ZEN_COLORS.edge, ZEN_COLORS.pale, ZEN_COLORS.body], seed: tear.seed + share * 100 });
    }
  }
}
