import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { GlowDisc } from '../../effects/GlowDisc.js';

const TAU = Math.PI * 2;

export class OrbArt {
  static ball(ctx, x, y, radius, turn) {
    const { gold } = CONFIG.theme.telegraph;
    if (radius <= 0.5) return;
    GlowDisc.render(ctx, x, y, radius * 2.6, gold, 0.6);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = gold;
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff6d6';
    ctx.beginPath();
    ctx.arc(-radius * 0.18, -radius * 0.18, radius * 0.52, 0, TAU);
    ctx.fill();
    ctx.lineCap = 'round';
    for (const [spin, tilt] of [[turn, 0.42], [-turn * 0.8 + 1, -0.36]]) {
      ctx.save();
      ctx.rotate(spin);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.32, radius * Math.abs(tilt), 0, -0.5, Math.PI + 0.5);
      ctx.strokeStyle = ZEN_COLORS.ink;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = ZEN_COLORS.edge;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  static gather(ctx, boss, { radius }) {
    const progress = boss.expression.intensity();
    const { gold } = CONFIG.theme.telegraph;
    const x = boss.x + Math.cos(boss.angle) * boss.radius;
    const y = boss.y + Math.sin(boss.angle) * boss.radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = gold;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    for (let index = 0; index < 14; index++) {
      const travel = (boss.time * 1.7 + index * 0.27) % 1;
      const angle = index * 2.4;
      const far = radius + 74 * (1 - travel);
      ctx.globalAlpha = Math.sin(Math.PI * travel) * (0.35 + 0.5 * progress);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * far, Math.sin(angle) * far);
      ctx.lineTo(Math.cos(angle) * (far + 18), Math.sin(angle) * (far + 18));
      ctx.stroke();
    }
    ctx.restore();
    OrbArt.ball(ctx, x, y, radius * Easing.outBack(Easing.clamp01(progress / 0.75), 1.4), boss.time * 5);
  }

  static swing(ctx, boss, age) {
    const progress = age / 0.24;
    if (progress < 0 || progress >= 1) return;
    const head = -0.95 + 1.9 * Easing.out(Math.min(1, progress * 1.6));
    const tail = -0.95 + 1.9 * Easing.in(progress);
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(boss.angle);
    ctx.globalAlpha = 1 - progress ** 3;
    ctx.lineCap = 'round';
    for (const [color, width] of [[ZEN_COLORS.ink, 17], [ZEN_COLORS.pale, 11], ['#ffffff', 5]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius + 20, tail, Math.max(tail + 0.01, head));
      ctx.stroke();
    }
    ctx.restore();
  }

  static orb(ctx, orb) {
    const { x, y, radius, trail, exchanges, age, color } = orb;
    const size = radius * (1 + 0.05 * (exchanges - 1));
    ctx.save();
    ctx.fillStyle = color;
    trail.forEach((point, index) => {
      const share = (index + 1) / trail.length;
      ctx.globalAlpha = 0.32 * share ** 2;
      ctx.beginPath();
      ctx.arc(point.x, point.y, size * (0.3 + 0.62 * share), 0, TAU);
      ctx.fill();
    });
    ctx.restore();
    OrbArt.ball(ctx, x, y, size, age * (5 + exchanges * 2));
  }
}
