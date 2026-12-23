import { CONFIG } from '../data/config.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { ClearSpot } from './ClearSpot.js';

const TAU = Math.PI * 2;
const SIDES = 6;

export class SurgeRing {
  static render(ctx, enemy) {
    const { surge, x, y, radius, time } = enemy;
    const { ring } = CONFIG.combat.blue;
    const color = CONFIG.theme.telegraph.blue;
    const { progress } = surge;
    const flash = Math.max(0, 1 - (time - surge.struckAt) / ring.flash);
    const reach = radius + ring.near + ring.far * (1 - progress);
    const pulse = 0.5 + 0.5 * Math.sin(surge.age * ring.pulse * (1 + progress / 2));
    ctx.save();
    GlowDisc.render(ctx, x, y, radius * ring.glow, color, 0.3 + progress * 0.35 + pulse * 0.1);
    SurgeRing.renderSparks(ctx, enemy, ring, progress);
    SurgeRing.trace(ctx, x, y, reach, time * ring.spin);
    SurgeRing.stroke(ctx, flash > 0 ? '#ffffff' : color, ring.width + flash * 4);
    SurgeRing.trace(ctx, x, y, radius + ring.near, -time * ring.spin);
    ctx.globalAlpha = 0.55 + pulse * 0.35;
    SurgeRing.stroke(ctx, ring.light, ring.width / 2);
    ctx.restore();
  }

  static trace(ctx, x, y, reach, turn) {
    ctx.beginPath();
    for (let index = 0; index < SIDES; index++) {
      const angle = turn + (index / SIDES) * TAU;
      ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    ctx.closePath();
  }

  static stroke(ctx, color, width) {
    const { color: dark, width: edge } = CONFIG.theme.telegraphOutline;
    ctx.strokeStyle = dark;
    ctx.lineWidth = width + edge * 2;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  static renderSparks(ctx, { x, y, radius, time }, { sparks, light, far }, progress) {
    ctx.fillStyle = light;
    for (let index = 0; index < sparks; index++) {
      const travel = (time * 1.4 + index / sparks) % 1;
      const angle = index * 2.4 + travel * 0.7;
      const reach = radius + far * 1.3 * (1 - travel);
      ctx.globalAlpha = travel * (0.4 + progress * 0.6);
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 2 + travel * 2.5, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  static markArea({ marks }) {
    const { gap, size } = CONFIG.combat.blue.ring.mark;
    return { width: (marks - 1) * gap + size * 2, height: size * 2 };
  }

  static markSpot({ surge, x, y, radius }, view) {
    const { near, mark } = CONFIG.combat.blue.ring;
    const reach = radius + near + mark.lift;
    const spots = [reach, -reach, -reach - mark.higher].map((lift) => ({ x, y: y + lift }));
    return ClearSpot.pick(spots, SurgeRing.markArea(surge.settings), view);
  }

  static renderMarks(ctx, enemy, view) {
    const { surge } = enemy;
    const { mark } = CONFIG.combat.blue.ring;
    const { marks } = surge.settings;
    const color = CONFIG.theme.telegraph.blue;
    const { x, y: centerY } = SurgeRing.markSpot(enemy, view);
    for (let index = 0; index < marks; index++) {
      const centerX = x + (index - (marks - 1) / 2) * mark.gap;
      const standing = index < surge.left;
      ctx.beginPath();
      [[0, -1], [0.72, 0], [0, 1], [-0.72, 0]].forEach(([dx, dy]) => ctx.lineTo(centerX + dx * mark.size, centerY + dy * mark.size));
      ctx.closePath();
      ctx.fillStyle = standing ? color : CONFIG.theme.telegraphOutline.color;
      ctx.fill();
      SurgeRing.stroke(ctx, standing ? '#ffffff' : color, mark.width);
    }
  }
}
