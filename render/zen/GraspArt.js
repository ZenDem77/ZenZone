import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { CueRing } from '../../ui/CueRing.js';
import { WarningZone } from '../WarningZone.js';
import { ShardBurst } from './ShardBurst.js';
import { SkillPrompt } from './SkillPrompt.js';

const FINGERS = [
  { base: [-18, -24], open: [[9, -37], [32, -43]], closed: [[4, -28], [19, -17]] },
  { base: [-13, -2], open: [[20, -4], [50, -3]], closed: [[8, -5], [25, -1]] },
  { base: [-18, 20], open: [[9, 30], [33, 37]], closed: [[4, 20], [19, 15]] },
  { base: [-40, 27], open: [[-24, 50], [-2, 61]], closed: [[-14, 41], [7, 32]] },
];
const PALM = [[-64, -14], [-34, -34], [-10, -30], [-6, 0], [-10, 26], [-36, 34], [-64, 14]];
const REST = 22;

export class GraspArt {
  static between([fromX, fromY], [toX, toY], share) {
    return [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share];
  }

  static outline(ctx, width) {
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = width + 5;
    ctx.stroke();
  }

  static palmShape(ctx) {
    ctx.beginPath();
    PALM.forEach((point, index) => {
      const next = PALM[(index + 1) % PALM.length];
      const [x, y] = GraspArt.between(point, next, 0.5);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.quadraticCurveTo(...point, x, y);
    });
    ctx.quadraticCurveTo(...PALM[0], ...GraspArt.between(PALM[0], PALM[1], 0.5));
    ctx.closePath();
    GraspArt.outline(ctx, 3);
    ctx.fillStyle = ZEN_COLORS.body;
    ctx.fill();
    ctx.strokeStyle = ZEN_COLORS.edge;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  static finger(ctx, { base, open, closed }, curl) {
    const middle = GraspArt.between(open[0], closed[0], curl);
    const tip = GraspArt.between(open[1], closed[1], curl);
    const angle = Math.atan2(tip[1] - middle[1], tip[0] - middle[0]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(...base);
    ctx.quadraticCurveTo(...middle, ...tip);
    GraspArt.outline(ctx, 13);
    ctx.strokeStyle = ZEN_COLORS.edge;
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.strokeStyle = ZEN_COLORS.body;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.save();
    ctx.translate(...tip);
    ctx.rotate(angle);
    ctx.beginPath();
    [[-1, -6], [15, 0], [-1, 6]].forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    ctx.fillStyle = ZEN_COLORS.pale;
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  static arm(ctx, boss, angle, reach) {
    const from = boss.radius * 0.7;
    const length = reach - 46 - from;
    if (length <= 0) return;
    const steps = Math.max(3, Math.ceil(length / 26));
    const edge = (side) => Array.from({ length: steps + 1 }, (_, index) => {
      const share = index / steps;
      return [from + length * share, side * (24 - 11 * share + 2.4 * Math.sin(share * 8 + boss.time * 13 + side))];
    });
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(angle);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    [...edge(-1), ...edge(1).reverse()].forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    GraspArt.outline(ctx, 3);
    ctx.fillStyle = ZEN_COLORS.deep;
    ctx.fill();
    ctx.strokeStyle = ZEN_COLORS.edge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  static hand(ctx, boss, { angle, reach, curl, scale = 1, palm = true, fingers = true }) {
    ctx.save();
    ctx.translate(boss.x + Math.cos(angle) * reach, boss.y + Math.sin(angle) * reach);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    if (palm) GraspArt.palmShape(ctx);
    if (fingers) FINGERS.forEach((finger) => GraspArt.finger(ctx, finger, curl));
    ctx.restore();
  }

  static windup(ctx, boss, { length, width }) {
    const progress = boss.expression.intensity();
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(boss.angle);
    WarningZone.paint(ctx, (share) => {
      ctx.beginPath();
      ctx.roundRect(0, (-width / 2) * share, length, width * share, [0, 34 * share, 34 * share, 0]);
    }, CONFIG.theme.telegraph.red, progress);
    ctx.restore();
    const grown = Easing.outBack(Easing.clamp01(progress / 0.35), 1.6);
    const shiver = progress > 0.55 ? Math.sin(boss.time * 62) * 2.2 * progress : 0;
    const reach = boss.radius + 34 + REST * grown - 26 * Easing.inOut(Easing.clamp01((progress - 0.35) / 0.5));
    GlowDisc.render(ctx, boss.x + Math.cos(boss.angle) * reach, boss.y + Math.sin(boss.angle) * reach, 90 * grown, ZEN_COLORS.glow, 0.5);
    GraspArt.hand(ctx, boss, { angle: boss.angle + shiver * 0.01, reach: reach + shiver, curl: -0.12 * progress, scale: Math.max(0.01, 0.95 * grown) });
  }

  static gesture(ctx, boss, { length }, { kind, at, angle, x, y }) {
    const age = boss.time - at;
    if (kind === 'shatter') {
      ShardBurst.render(ctx, x, y, age / 0.45, { count: 13, reach: 88, size: 15, colors: [ZEN_COLORS.edge, ZEN_COLORS.pale] });
      return;
    }
    const life = kind === 'reach' ? 0.46 : 0.3;
    if (age > life) return;
    const out = kind === 'reach' ? Easing.out(Easing.clamp01(age / 0.1)) : 1;
    const back = Easing.in(Easing.clamp01((age - life * 0.5) / (life * 0.5)));
    const far = kind === 'reach' ? length - 34 : 150;
    const curl = kind === 'reach' ? Easing.clamp01((age - 0.08) / 0.08) : 0;
    const reach = boss.radius + 20 + (far - boss.radius - 20) * out * (1 - back);
    ctx.save();
    ctx.globalAlpha = 1 - back ** 2;
    GraspArt.arm(ctx, boss, angle, reach);
    GraspArt.hand(ctx, boss, { angle, reach, curl, scale: 1.05 - back * 0.4 });
    ctx.restore();
  }

  static sweep(ctx, boss, { player, turn }, { time }) {
    const share = Easing.clamp01(boss.scriptTime / time);
    const reach = Math.hypot(player.x - boss.x, player.y - boss.y);
    const swept = (2 * turn * share * 0.13) / time;
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = ZEN_COLORS.pale;
    for (let step = 0; step < 5; step++) {
      ctx.globalAlpha = 0.3 * (1 - step / 5);
      ctx.lineWidth = 46 - step * 6;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, reach, boss.angle - (swept * step) / 5, boss.angle - (swept * (step + 1)) / 5, swept > 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  static palm(ctx, boss, held, settings) {
    const { player } = held;
    const reach = Math.hypot(player.x - boss.x, player.y - boss.y);
    GraspArt.sweep(ctx, boss, held, settings.hold);
    GlowDisc.render(ctx, player.x, player.y, 84, ZEN_COLORS.glow, 0.55);
    GraspArt.arm(ctx, boss, boss.angle, reach);
    GraspArt.hand(ctx, boss, { angle: boss.angle, reach, curl: 1, fingers: false });
  }

  static fingers(ctx, boss, { player, cued }, remaining) {
    const reach = Math.hypot(player.x - boss.x, player.y - boss.y);
    GraspArt.hand(ctx, boss, { angle: boss.angle, reach, curl: 1, palm: false });
    if (cued) CueRing.render(ctx, player.x, player.y, player.radius + 14, CONFIG.theme.telegraph.gold, remaining);
  }

  static prompt(ctx, boss, { player, cued, tried }) {
    if (cued && !tried) SkillPrompt.render(ctx, boss, player, 'defend');
  }
}
