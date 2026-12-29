import { CONFIG } from '../../data/config.js';
import { PASH_SCENES } from '../../data/pash/scenes.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { FistArt } from '../../render/bosses/FistArt.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { Easing } from '../Easing.js';

const TAU = Math.PI * 2;
const { colors: COLORS } = PASH_SCENES;
const spread = ({ seed, count }, make) => {
  const random = new SeededRandom(seed);
  return Array.from({ length: count }, (_, index) => make(random, index));
};
const STREAKS = spread(PASH_SCENES.streaks, (random) => ({ angle: random.next() * TAU, phase: random.next(), long: random.range(0.5, 1), wide: random.range(1.5, 4.5) }));
const LINES = spread(PASH_SCENES.lines, (random, index) => ({ angle: ((index + random.next() * 0.7) / PASH_SCENES.lines.count) * TAU, from: random.range(0.8, 1.5), wide: random.range(0.012, 0.05) }));
const CRACKS = spread(PASH_SCENES.cracks, (random, index) => ({ angle: ((index + random.next() * 0.6) / PASH_SCENES.cracks.count) * TAU, long: random.range(0.55, 1), bends: Array.from({ length: PASH_SCENES.cracks.joints }, () => random.range(-0.2, 0.2)) }));
const SHARDS = spread(PASH_SCENES.shards, (random) => ({ angle: random.next() * TAU, reach: random.range(0.35, 1), high: random.range(0.4, 1), size: random.range(...PASH_SCENES.shards.size), spin: random.range(-9, 9), shape: [random.range(0.5, 1), random.range(0.4, 0.9)] }));
const MOTES = spread(PASH_SCENES.motes, (random) => ({ x: random.next(), y: random.next(), size: random.range(1.2, 4), rate: random.range(0.5, 1.4) }));

export class BreathArt {
  static streaks(ctx, { x, y }, time, opacity) {
    if (opacity <= 0) return;
    const { from, to, long, rate } = PASH_SCENES.streaks;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = COLORS.wind;
    ctx.lineCap = 'round';
    STREAKS.forEach((streak) => {
      const run = (time * rate + streak.phase) % 1;
      const reach = to - (to - from) * run ** 1.5;
      const tail = reach + long * streak.long * (0.5 + run);
      const bend = streak.angle + 0.16;
      ctx.globalAlpha = opacity * Math.sin(run * Math.PI) * 0.6;
      ctx.lineWidth = streak.wide * (1.3 - run * 0.6);
      ctx.beginPath();
      ctx.moveTo(Math.cos(streak.angle) * reach, Math.sin(streak.angle) * reach);
      ctx.quadraticCurveTo(Math.cos(streak.angle + 0.05) * (reach + tail) * 0.5, Math.sin(streak.angle + 0.05) * (reach + tail) * 0.5, Math.cos(bend) * tail, Math.sin(bend) * tail);
      ctx.stroke();
    });
    ctx.restore();
  }

  static lines(ctx, { x, y }, color, opacity, scale = 1) {
    if (opacity <= 0) return;
    const { from, to } = PASH_SCENES.lines;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    LINES.forEach((line) => {
      const near = from * line.from * scale;
      const far = to * scale;
      ctx.moveTo(Math.cos(line.angle) * near, Math.sin(line.angle) * near);
      ctx.lineTo(Math.cos(line.angle - line.wide) * far, Math.sin(line.angle - line.wide) * far);
      ctx.lineTo(Math.cos(line.angle + line.wide) * far, Math.sin(line.angle + line.wide) * far);
      ctx.closePath();
    });
    ctx.fill();
    ctx.restore();
  }

  static fist(ctx, { x, y }, radius, angle, { opacity = 1, age = 0, trail = 0, dark = false } = {}) {
    if (opacity <= 0 || radius <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    GlowDisc.render(ctx, 0, 0, radius * 1.6, COLORS.gold, 0.4 * opacity);
    ctx.rotate(angle);
    if (trail > 0) FistArt.trail(ctx, radius, COLORS.gold, age, trail);
    ctx.globalAlpha = opacity;
    FistArt.shape(ctx, radius, true, COLORS.gold, dark ? '#3a3159' : '#fff3d2');
    ctx.restore();
  }

  static finger(ctx, boss, angle, out) {
    const { reach, long, wide } = PASH_SCENES.finger;
    const hand = boss.figure.hands[1];
    if (out <= 0 || Math.hypot(hand.x, hand.y) < reach * 0.5) return;
    ctx.save();
    ctx.translate(boss.x + hand.x * boss.radius, boss.y + (hand.y + boss.figure.lift) * boss.radius);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.roundRect(9, -wide / 2, (long + 5) * out, wide, wide / 2);
    ctx.fillStyle = '#e2b98d';
    ctx.fill();
    ctx.strokeStyle = '#3a2418';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  static ring(ctx, { x, y, size, skip }, age) {
    const { time, from, to, flat, drops } = PASH_SCENES.ring;
    const share = age / time;
    if (share < 0 || share >= 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = COLORS.pale;
    [0, 0.16].forEach((late) => {
      const own = Easing.clamp01((share - late) / (1 - late));
      if (own <= 0) return;
      const reach = (from + (to - from) * Easing.out(own)) * size;
      ctx.globalAlpha = 0.85 * (1 - own);
      ctx.lineWidth = 0.5 + 4.5 * (1 - own) * size;
      ctx.beginPath();
      ctx.ellipse(0, 0, reach, reach * flat, 0, 0, TAU);
      ctx.stroke();
    });
    if (skip) {
      ctx.fillStyle = COLORS.wind;
      for (let index = 0; index < drops; index++) {
        const angle = (index / drops) * TAU + 0.4;
        const out = (20 + 66 * share * (0.7 + 0.3 * (index % 3))) * size;
        const high = Math.sin(Math.min(1, share * 1.7) * Math.PI) * 46 * size * (0.6 + 0.2 * (index % 3));
        ctx.globalAlpha = 1 - share;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * out, Math.sin(angle) * out * flat - high, 3.6 * size * (1 - share * 0.6), 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  static cracks(ctx, { x, y }, grown, opacity) {
    if (grown <= 0 || opacity <= 0) return;
    const { long } = PASH_SCENES.cracks;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.72);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    CRACKS.forEach((crack) => {
      ctx.moveTo(0, 0);
      crack.bends.forEach((bend, index) => {
        const reach = ((index + 1) / crack.bends.length) * long * crack.long * grown;
        ctx.lineTo(Math.cos(crack.angle + bend) * reach, Math.sin(crack.angle + bend) * reach);
      });
    });
    ctx.globalAlpha = opacity * 0.5;
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = COLORS.wind;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  static hole(ctx, { x, y }, radius, opacity = 1) {
    if (radius <= 1 || opacity <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    CRACKS.forEach((crack, index) => {
      const reach = radius * (0.82 + 0.18 * (index % 2) + crack.bends[0] * 0.4);
      ctx.lineTo(Math.cos(crack.angle) * reach, Math.sin(crack.angle) * reach * 0.72);
    });
    ctx.closePath();
    ctx.fillStyle = COLORS.deep;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COLORS.wind;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  static shards(ctx, { x, y }, share, scale = 1) {
    if (share <= 0 || share >= 1) return;
    const { reach, high } = PASH_SCENES.shards;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    SHARDS.forEach((shard, index) => {
      const out = reach * shard.reach * Easing.out(share) * scale;
      const up = Math.sin(share * Math.PI) * high * shard.high * scale;
      const size = shard.size * (1 - share * 0.75) * scale;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - share) * 2.5);
      ctx.translate(Math.cos(shard.angle) * out, Math.sin(shard.angle) * out * 0.72 - up);
      ctx.rotate(shard.angle + share * shard.spin);
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * shard.shape[0], size * shard.shape[1]);
      ctx.lineTo(-size * 0.4, -size * shard.shape[0]);
      ctx.closePath();
      ctx.fillStyle = index % 3 ? '#8f86b8' : COLORS.pale;
      ctx.fill();
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  static motes(ctx, time, opacity) {
    const { width, height } = CONFIG.canvas;
    ctx.save();
    ctx.fillStyle = COLORS.wind;
    MOTES.forEach(({ x, y, size, rate }) => {
      const drop = (y * height + time * PASH_SCENES.motes.rate * rate) % height;
      ctx.globalAlpha = opacity * 0.5 * Math.sin((drop / height) * Math.PI);
      ctx.beginPath();
      ctx.arc(x * width + Math.sin(time * rate + y * 9) * 12, drop, size, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  static moon(ctx, { x, y }, radius, opacity) {
    if (opacity <= 0) return;
    GlowDisc.render(ctx, x, y, radius * 2, COLORS.gold, 0.5 * opacity);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = COLORS.pale;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = opacity * 0.13;
    ctx.fillStyle = COLORS.under;
    [[-0.35, -0.3, 0.22], [0.3, 0.12, 0.29], [-0.14, 0.47, 0.16], [0.44, -0.46, 0.12]].forEach(([dx, dy, size]) => {
      ctx.beginPath();
      ctx.arc(x + dx * radius, y + dy * radius, size * radius, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  static get tone() {
    const { pale, night, ink, wind } = COLORS;
    return Comfort.reduceFlashes ? { ground: night, mark: wind } : { ground: pale, mark: ink };
  }
}
