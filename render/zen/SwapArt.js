import { Easing } from '../../cinematics/Easing.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { ShardBurst } from './ShardBurst.js';

const TAU = Math.PI * 2;

export class SwapArt {
  static rift(ctx, { x, y, radius }, time, progress) {
    const open = Easing.outBack(Easing.clamp01(progress / 0.45), 1.3);
    const reach = Math.max(0.1, (radius + 24) * open);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = ZEN_COLORS.deep;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(0, 0, reach, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    for (const [color, width] of [[ZEN_COLORS.ink, 9], [ZEN_COLORS.pale, 4]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = ZEN_COLORS.edge;
    ctx.lineWidth = 4;
    for (let arm = 0; arm < 3; arm++) {
      ctx.save();
      ctx.rotate(time * 6 + (arm / 3) * TAU);
      ctx.beginPath();
      ctx.arc(reach * 0.42, 0, reach * 0.42, 0.3, 2.5);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 0.9 * (1 - progress);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, reach + 70 * (1 - progress), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  static link(ctx, boss, target) {
    if (!target) return;
    const progress = boss.expression.intensity();
    const length = Math.hypot(target.x - boss.x, target.y - boss.y);
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(Math.atan2(target.y - boss.y, target.x - boss.x));
    ctx.strokeStyle = ZEN_COLORS.pale;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.35 + 0.5 * progress;
    ctx.setLineDash([12, 14]);
    for (const side of [-1, 1]) {
      ctx.lineDashOffset = -side * boss.time * 190;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(length / 2, side * Math.min(70, length * 0.16), length, 0);
      ctx.stroke();
    }
    ctx.restore();
    SwapArt.rift(ctx, boss, boss.time, progress);
    SwapArt.rift(ctx, target, -boss.time, progress);
  }

  static trade(ctx, { zen, player }, age) {
    const progress = age / 0.32;
    if (progress < 0 || progress >= 1) return;
    const head = Easing.out(Math.min(1, progress * 1.8));
    const tail = Easing.inOut(progress);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalAlpha = 1 - progress ** 2;
    for (const [from, to, colors] of [[zen, player, [ZEN_COLORS.ink, ZEN_COLORS.edge]], [player, zen, [ZEN_COLORS.ink, '#ffffff']]]) {
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      const point = (share) => {
        const side = Math.sin(Math.PI * share) * Math.min(56, length * 0.13);
        return [from.x + (to.x - from.x) * share - ((to.y - from.y) / length) * side, from.y + (to.y - from.y) * share + ((to.x - from.x) / length) * side];
      };
      colors.forEach((color, layer) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = (layer ? 9 : 17) * (1 - progress * 0.7);
        ctx.beginPath();
        for (let step = 0; step <= 10; step++) ctx.lineTo(...point(tail + (head - tail) * (step / 10)));
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  static blast(ctx, { radius }, progress) {
    const outer = radius * (0.74 + 0.3 * Easing.out(progress));
    const inner = outer * Easing.out(progress);
    GlowDisc.render(ctx, 0, 0, radius * 1.3, ZEN_COLORS.glow, 0.7 * (1 - progress));
    ctx.save();
    ctx.globalAlpha = 1 - progress ** 3;
    ctx.beginPath();
    ctx.arc(0, 0, outer, 0, TAU);
    ctx.moveTo(inner, 0);
    ctx.arc(0, 0, inner, 0, TAU, true);
    ctx.fillStyle = ZEN_COLORS.pale;
    ctx.fill();
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 4 * (1 - progress);
    ctx.stroke();
    ctx.restore();
    ShardBurst.render(ctx, 0, 0, progress, { count: 14, reach: radius * 1.05, size: 21, colors: [ZEN_COLORS.edge, ZEN_COLORS.pale, ZEN_COLORS.body], seed: 23 });
  }
}
