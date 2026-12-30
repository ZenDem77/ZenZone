import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { WarningZone } from '../WarningZone.js';
import { ShardBurst } from './ShardBurst.js';

const TAU = Math.PI * 2;
const LINK = 25;

export class ChainArt {
  static links(ctx, from, to, { wave = 0, phase = 0 } = {}) {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const count = Math.floor(length / LINK);
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x));
    for (let index = 0; index < count; index++) {
      const along = (index + 0.5) * LINK;
      const share = along / length;
      ctx.beginPath();
      ctx.ellipse(along, Math.sin(share * 9 + phase) * wave * Math.sin(Math.PI * share), 17, index % 2 ? 5 : 11, 0, 0, TAU);
      ctx.strokeStyle = ZEN_COLORS.ink;
      ctx.lineWidth = 13;
      ctx.stroke();
      ctx.strokeStyle = index % 2 ? ZEN_COLORS.edge : ZEN_COLORS.pale;
      ctx.lineWidth = 6.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  static hook(ctx, x, y, angle, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.beginPath();
    [[32, 0], [2, -9], [-9, -22], [-5, -5], [-15, 0], [-5, 5], [-9, 22], [2, 9]].forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = ZEN_COLORS.pale;
    ctx.fill();
    ctx.beginPath();
    [[32, 0], [2, 9], [-15, 0]].forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    ctx.fillStyle = ZEN_COLORS.edge;
    ctx.fill();
    ctx.restore();
  }

  static edge(entity, angle, extra = 0) {
    return { x: entity.x + Math.cos(angle) * (entity.radius + extra), y: entity.y + Math.sin(angle) * (entity.radius + extra) };
  }

  static windup(ctx, boss, { length, width }) {
    const progress = boss.expression.intensity();
    const { x, y, angle, radius, time } = boss;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    WarningZone.paint(ctx, (share) => {
      ctx.beginPath();
      ctx.rect(0, (-width / 2) * share, length, width * share);
    }, CONFIG.theme.telegraph.red, progress);
    ctx.restore();
    const spin = time * 7 + progress ** 2 * 22;
    const loop = 46 * Easing.outBack(Easing.clamp01(progress / 0.3), 1.5);
    const hand = ChainArt.edge(boss, angle + 1.15, 22);
    if (loop <= 1) return;
    ctx.save();
    ctx.translate(hand.x, hand.y);
    ctx.rotate(spin);
    ctx.globalAlpha = 0.28 * progress;
    ctx.strokeStyle = ZEN_COLORS.pale;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, loop + 18, -2.6, 0);
    ctx.stroke();
    ctx.restore();
    const tip = { x: hand.x + Math.cos(spin) * loop, y: hand.y + Math.sin(spin) * loop };
    ChainArt.links(ctx, hand, tip);
    ChainArt.hook(ctx, tip.x, tip.y, spin, 1.05);
  }

  static shot(ctx, boss, { at, angle, reach }) {
    const age = boss.time - at;
    if (age > 0.42) return;
    const out = Easing.out(Easing.clamp01(age / 0.09)) * (1 - Easing.in(Easing.clamp01((age - 0.15) / 0.27)));
    const far = boss.radius + (reach - boss.radius - 30) * out;
    const tip = { x: boss.x + Math.cos(angle) * far, y: boss.y + Math.sin(angle) * far };
    ChainArt.links(ctx, ChainArt.edge(boss, angle), tip, { wave: 26 * (1 - out), phase: age * 40 });
    ChainArt.hook(ctx, tip.x, tip.y, angle, 1.35);
    ChainArt.whip(ctx, boss, tip, angle, age / 0.24);
  }

  static whip(ctx, boss, tip, angle, progress) {
    if (progress >= 1) return;
    const from = ChainArt.edge(boss, angle);
    const out = Easing.out(progress);
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = 6 * (1 - progress) + 1;
    for (const side of [-1, 1]) {
      const across = side * (20 + 10 * out);
      const spot = ({ x, y }, share) => [from.x + (x - from.x) * share - Math.sin(angle) * across, from.y + (y - from.y) * share + Math.cos(angle) * across];
      ctx.beginPath();
      ctx.moveTo(...spot(tip, 0.1 + 0.5 * out));
      ctx.lineTo(...spot(tip, 0.45 + 0.5 * out));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(from.x, from.y, 12 + 20 * out, 30 + 50 * out, angle, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ShardBurst.render(ctx, tip.x, tip.y, progress, { count: 9, reach: 90, size: 16, colors: [ZEN_COLORS.pale, ZEN_COLORS.edge, '#ffffff'], seed: 31 });
  }

  static taut(ctx, boss, player) {
    ChainArt.tie(ctx, boss, player, { wave: 9 * Math.max(0, 1 - boss.scriptTime / 0.25), phase: boss.time * 55 });
  }

  static slack(ctx, boss, player, near) {
    const distance = Math.hypot(player.x - boss.x, player.y - boss.y);
    ctx.save();
    ctx.globalAlpha = 1 - Easing.clamp01((distance - near) / 110);
    if (ctx.globalAlpha > 0) ChainArt.tie(ctx, boss, player, { wave: 6, phase: boss.time * 14 });
    ctx.restore();
  }

  static tie(ctx, boss, player, sway) {
    const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
    const tip = ChainArt.edge(player, angle + Math.PI, 12);
    ChainArt.links(ctx, ChainArt.edge(boss, angle), tip, sway);
    ctx.save();
    ctx.lineWidth = 9;
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 7, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = ZEN_COLORS.pale;
    ctx.stroke();
    ctx.restore();
    ChainArt.hook(ctx, tip.x, tip.y, angle, 0.8);
  }

  static snap(ctx, boss, { at, from, to }) {
    const progress = (boss.time - at) / 0.5;
    if (progress >= 1) return;
    for (const [index, share] of [0.25, 0.5, 0.75].entries()) {
      ShardBurst.render(ctx, from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share, progress, { count: 7, reach: 74, size: 12, colors: [ZEN_COLORS.pale, ZEN_COLORS.edge], seed: 11 + index });
    }
  }
}
