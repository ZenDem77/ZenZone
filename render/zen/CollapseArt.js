import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { Comfort } from '../../systems/Comfort.js';
import { SeededRandom } from '../SeededRandom.js';
import { ShardBurst } from './ShardBurst.js';

const TAU = Math.PI * 2;
const STREAKS = 46;
const STONES = 18;
const RINGS = 3;
const BLAST = 0.6;

const random = new SeededRandom(105);
const PULLED = Array.from({ length: STREAKS }, () => ({ angle: random.range(0, TAU), phase: random.next(), far: random.range(260, 620), long: random.range(0.7, 1.4) }));
const LOOSE = Array.from({ length: STONES }, (_, index) => ({
  angle: random.range(0, TAU),
  phase: random.next(),
  far: random.range(240, 520),
  size: random.range(6, 13),
  spin: random.range(-9, 9),
  color: ZEN_COLORS.rock[index % ZEN_COLORS.rock.length],
  shape: Array.from({ length: 5 }, (__, corner) => [(corner / 5) * TAU, random.range(0.7, 1.15)]),
}));

export class CollapseArt {
  static render(ctx, boss, { width, height }) {
    const { x, y, radius, surge: { age, progress, stillness } } = boss;
    const flow = 0.55 * age + 0.28 * age ** 2;
    const near = radius + 24;
    const shut = Easing.out(stillness);
    ctx.save();
    ctx.globalAlpha = 0.5 * Easing.out(progress) + 0.28 * shut;
    ctx.fillStyle = ZEN_COLORS.night;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    GlowDisc.render(ctx, x, y, (190 + 190 * progress) * (1 - 0.62 * shut), CONFIG.theme.telegraph.blue, 0.2 + 0.35 * progress + 0.35 * shut);
    ctx.save();
    ctx.translate(x, y);
    if (stillness > 0) CollapseArt.implode(ctx, near, shut);
    if (shut < 1) {
      CollapseArt.rings(ctx, flow, near, progress, 1 - shut);
      CollapseArt.stones(ctx, flow, near, progress, 1 - shut);
      CollapseArt.streaks(ctx, flow, near, progress, 1 - shut);
    }
    ctx.restore();
  }

  static implode(ctx, near, shut) {
    ctx.strokeStyle = CONFIG.combat.blue.ring.light;
    ctx.globalAlpha = 0.35 + 0.65 * shut;
    ctx.lineWidth = 3 + 9 * shut;
    ctx.beginPath();
    ctx.arc(0, 0, near + 460 * (1 - shut), 0, TAU);
    ctx.stroke();
  }

  static rings(ctx, flow, near, progress, fade) {
    ctx.strokeStyle = CONFIG.theme.telegraph.blue;
    for (let index = 0; index < RINGS; index++) {
      const travel = (flow * 0.8 + index / RINGS) % 1;
      ctx.globalAlpha = fade * Math.sin(Math.PI * travel) * (0.25 + 0.45 * progress);
      ctx.lineWidth = 3 + 7 * travel;
      ctx.beginPath();
      ctx.arc(0, 0, near + 520 * (1 - travel) ** 1.7, 0, TAU);
      ctx.stroke();
    }
  }

  static streaks(ctx, flow, near, progress, fade) {
    ctx.fillStyle = CONFIG.combat.blue.ring.light;
    for (const { angle, phase, far, long } of PULLED) {
      const travel = (flow * 1.25 + phase) % 1;
      const head = near + far * (1 - travel) ** 1.8;
      const tail = head + (26 + 110 * travel * (0.35 + 0.65 * progress)) * long;
      const turn = angle + travel * 0.6;
      const wide = 1.4 + 3.4 * travel;
      ctx.globalAlpha = fade * Math.sin(Math.PI * travel) * (0.35 + 0.6 * progress);
      ctx.save();
      ctx.rotate(turn);
      ctx.beginPath();
      [[head, 0], [head + 8, wide], [tail, 0], [head + 8, -wide]].forEach((point) => ctx.lineTo(...point));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  static stones(ctx, flow, near, progress, fade) {
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    for (const { angle, phase, far, size, spin, color, shape } of LOOSE) {
      const travel = (flow * 0.62 + phase) % 1;
      const reach = near + far * (1 - travel) ** 1.5;
      const turn = angle + travel ** 2 * 2.2;
      const scale = size * (1 - 0.55 * travel ** 3);
      ctx.globalAlpha = fade * Math.min(1, Math.sin(Math.PI * travel) * 2) * Math.min(1, progress * 3);
      ctx.save();
      ctx.translate(Math.cos(turn) * reach, Math.sin(turn) * reach);
      ctx.rotate(spin * travel);
      ctx.beginPath();
      shape.forEach(([corner, out]) => ctx.lineTo(Math.cos(corner) * scale * out, Math.sin(corner) * scale * out));
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }
  }

  static blast(ctx, { x, y, age }) {
    const progress = age / BLAST;
    if (progress < 0 || progress >= 1) return;
    const { light } = CONFIG.combat.blue.ring;
    const out = Easing.out(progress);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = light;
    ctx.globalAlpha = Comfort.flash(0.55) * Math.max(0, 1 - progress * 3);
    ctx.beginPath();
    ctx.arc(0, 0, 160 + 700 * out, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1 - Easing.in(progress);
    for (const { angle, far, long } of PULLED) {
      const head = 90 + (far + 260) * out;
      const tail = 60 + (far + 200) * Easing.inOut(progress);
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      [[head, 0], [head - 14, 4 * long], [Math.min(tail, head - 20), 0], [head - 14, -4 * long]].forEach((point) => ctx.lineTo(...point));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ShardBurst.render(ctx, x, y, progress, { count: 20, reach: 430, size: 20, colors: ZEN_COLORS.rock, seed: 31 });
  }
}
