import { Easing } from '../../cinematics/Easing.js';
import { DUNGEON_BOSSES } from '../../data/dungeonBosses.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { ClearSpot } from '../../ui/ClearSpot.js';
import { OutlinedText } from '../../ui/OutlinedText.js';
import { ShardBurst } from './ShardBurst.js';

const TAU = Math.PI * 2;
const HALF = 190;
const SHARPNESS = 1.5;

export class FriendArt {
  static get sheet() {
    if (!FriendArt.canvas) {
      FriendArt.canvas = document.createElement('canvas');
      FriendArt.canvas.width = FriendArt.canvas.height = HALF * 2 * SHARPNESS;
    }
    return FriendArt.canvas;
  }

  static lightAt(boss, calls, { id }, chosen, progress) {
    const open = Easing.outBack(Easing.clamp01(progress / 0.4), 1.4);
    const angle = -2.4 + 4.6 * progress ** 1.5 + (calls.findIndex((call) => call.id === id) / calls.length) * TAU;
    const pull = id === chosen?.id ? 1 + 0.45 * Easing.inOut(progress) : 1 - 0.35 * Easing.inOut(progress);
    const reach = (boss.radius + 30) * open * pull;
    return { x: boss.x + Math.cos(angle) * reach, y: boss.y + Math.sin(angle) * reach, turn: -angle * 0.5, open };
  }

  static light(ctx, { x, y, turn }, size, color, glow) {
    GlowDisc.render(ctx, x, y, size * 3.4, color, glow);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.beginPath();
    [[0, -1.25], [0.85, 0], [0, 1.25], [-0.85, 0]].forEach(([dx, dy]) => ctx.lineTo(dx * size, dy * size));
    ctx.closePath();
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.36, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  static lights(ctx, boss, calls, chosen) {
    const progress = boss.expression.intensity();
    for (const call of calls) {
      const spot = FriendArt.lightAt(boss, calls, call, chosen, progress);
      const mine = call.id === chosen?.id;
      FriendArt.light(ctx, spot, Math.max(0.1, (mine ? 11 + 9 * progress : 11 - 4 * progress) * spot.open), DUNGEON_BOSSES[call.id].colors.glow, mine ? 0.85 : 0.5);
    }
  }

  static flight(ctx, from, { x, y, tierId }, share) {
    const { glow } = DUNGEON_BOSSES[tierId].colors;
    const at = (part) => {
      const along = Easing.inOut(Easing.clamp01(part));
      const lift = Math.sin(Math.PI * along) * 46;
      return { x: from.x + (x - from.x) * along, y: from.y + (y - from.y) * along - lift, turn: from.turn + along * 4 };
    };
    ctx.save();
    ctx.fillStyle = glow;
    for (let step = 5; step > 0; step--) {
      const spot = at(share * 1.35 - step * 0.05);
      ctx.globalAlpha = 0.16 * (6 - step);
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, 15 - step * 2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1 - Easing.in(share);
    FriendArt.light(ctx, at(share * 1.35), 20 + 16 * Math.max(0, share - 0.74), glow, 0.85);
    ctx.restore();
  }

  static farewell(ctx, { x, y, radius, tierId }, share) {
    ShardBurst.render(ctx, x, y, share, { count: 12, reach: radius * 1.7, size: 13, colors: [DUNGEON_BOSSES[tierId].colors.glow, ZEN_COLORS.edge, ZEN_COLORS.pale], seed: 41 });
  }

  static echo(ctx, { x, y }, presence, paint) {
    if (presence <= 0) return;
    const { sheet } = FriendArt;
    const layer = sheet.getContext('2d');
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.globalAlpha = 1;
    layer.globalCompositeOperation = 'source-over';
    layer.clearRect(0, 0, sheet.width, sheet.height);
    layer.setTransform(SHARPNESS, 0, 0, SHARPNESS, (HALF - x) * SHARPNESS, (HALF - y) * SHARPNESS);
    paint(layer);
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.globalCompositeOperation = 'source-atop';
    layer.globalAlpha = ZEN_COLORS.echo.tint;
    layer.fillStyle = ZEN_COLORS.echo.color;
    layer.fillRect(0, 0, sheet.width, sheet.height);
    GlowDisc.render(ctx, x, y, HALF * 0.75 * presence, ZEN_COLORS.glow, 0.45);
    ctx.save();
    ctx.globalAlpha = ZEN_COLORS.echo.opacity * presence;
    ctx.drawImage(sheet, x - HALF, y - HALF, HALF * 2, HALF * 2);
    ctx.restore();
  }

  static name(ctx, { x, y, radius, tier }, presence) {
    const { size, gap, area } = ZEN_COLORS.echo.label;
    const spot = ClearSpot.pick([{ x, y: y - radius - gap }, { x, y: y + radius + gap }], area);
    ctx.save();
    ctx.globalAlpha = presence;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, tier.name, spot.x, spot.y, size);
    ctx.restore();
  }
}
