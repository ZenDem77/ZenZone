import { Easing } from '../../cinematics/Easing.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { STYLE_ART } from '../../data/zenStyle.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../SeededRandom.js';
import { ShardBurst } from './ShardBurst.js';

const TAU = Math.PI * 2;
const { star: STAR } = STYLE_ART;

export class StarArt {
  static rock(ctx, x, y, radius, seed, turn) {
    const random = new SeededRandom(STAR.seed + seed);
    const [light, pale, dark] = ZEN_COLORS.rock;
    const points = Array.from({ length: STAR.points }, (_, index) => {
      const angle = turn + ((index + random.range(-0.25, 0.25)) / STAR.points) * TAU;
      const far = radius * STAR.size * random.range(0.8, 1.2);
      return [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
    });
    ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.fill();
    points.forEach((point, index) => {
      if (index % 2) return;
      ctx.beginPath();
      [[x, y], point, points[(index + 1) % points.length]].forEach((corner) => ctx.lineTo(...corner));
      ctx.closePath();
      ctx.fillStyle = index % 4 ? pale : dark;
      ctx.fill();
    });
    ctx.beginPath();
    points.forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  static gather(ctx, boss, { count, orbit, radius }) {
    const progress = Easing.clamp01((boss.time - boss.windupStartedAt) / (boss.hitAt - boss.windupStartedAt));
    ctx.save();
    for (let index = 0; index < count; index++) {
      const angle = boss.angle + ((index + 0.5) / count) * TAU - (1 - progress) * 2;
      const far = orbit + 130 * (1 - Easing.out(progress));
      ctx.globalAlpha = progress;
      GlowDisc.render(ctx, boss.x + Math.cos(angle) * far, boss.y + Math.sin(angle) * far, radius * 2.6, ZEN_COLORS.glow, 0.7);
      StarArt.rock(ctx, boss.x + Math.cos(angle) * far, boss.y + Math.sin(angle) * far, radius * progress, index + 1, angle * 2);
    }
    ctx.restore();
  }

  static waiting(ctx, { x, y }, { aim, fireAt, seed }, time, { radius, lock }, line) {
    const ready = aim === null ? 0 : Easing.clamp01(1 - (fireAt - time) / lock);
    ctx.save();
    if (aim !== null) {
      ctx.lineCap = 'round';
      for (const [color, width, alpha] of [[ZEN_COLORS.ink, radius * 1.1, 0.3], [ZEN_COLORS.glow, radius * 0.7, 0.55], ['#ffffff', 3, 0.9]]) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha * (0.35 + 0.65 * ready);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(aim) * line, y + Math.sin(aim) * line);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    GlowDisc.render(ctx, x, y, radius * (2.4 + 1.6 * ready), aim === null ? ZEN_COLORS.glow : '#ffffff', 0.55 + 0.35 * ready);
    StarArt.rock(ctx, x, y, radius, seed, time * 2 + seed);
    ctx.restore();
  }

  static launch(ctx, { x, y, aim }, age) {
    const progress = age / STAR.launch.time;
    if (progress >= 1) return;
    const reach = STAR.launch.reach * Easing.out(progress);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aim);
    ctx.globalAlpha = 1 - progress;
    GlowDisc.render(ctx, 0, 0, reach, '#ffffff', 0.8 * (1 - progress));
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5 * (1 - progress);
    for (const turn of [2.3, 2.75, Math.PI, -2.75, -2.3]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(turn) * reach * 0.4, Math.sin(turn) * reach * 0.4);
      ctx.lineTo(Math.cos(turn) * reach * 1.3, Math.sin(turn) * reach * 1.3);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, reach * 0.35, reach, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  static flying(ctx, { x, y, vx, vy, radius, seed, age }) {
    const angle = Math.atan2(vy, vx);
    const long = Math.min(STAR.trail, age * 640);
    ctx.save();
    ctx.lineCap = 'round';
    for (const [color, width, share] of [[ZEN_COLORS.glow, radius * 1.7, 1], ['#ffffff', radius * 0.7, 0.7]]) {
      const paint = ctx.createLinearGradient(x, y, x - Math.cos(angle) * long * share - 0.01, y - Math.sin(angle) * long * share);
      paint.addColorStop(0, color);
      paint.addColorStop(1, `${color}00`);
      ctx.strokeStyle = paint;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - Math.cos(angle) * long * share, y - Math.sin(angle) * long * share);
      ctx.stroke();
    }
    StarArt.rock(ctx, x, y, radius, seed, age * 9);
    ctx.restore();
  }

  static shatter(ctx, spots, age) {
    const progress = age / STAR.fallen;
    if (progress >= 1) return;
    spots.forEach(({ x, y }, index) => ShardBurst.render(ctx, x, y, progress, { count: 7, reach: 46, size: 12, colors: ZEN_COLORS.rock, seed: 60 + index }));
  }
}
