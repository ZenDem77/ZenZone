import { TOTEM } from '../data/items.js';
import { TOTEM_SCENE } from '../data/totemScene.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { ItemIcon } from '../ui/ItemIcon.js';

const TAU = Math.PI * 2;
const THICK = 0.2;
const { colors: COLORS, face: FACE, eyes: EYES } = TOTEM_SCENE;

export class TotemArt {
  static crack = [[0.1, -1.5], [-0.25, -0.75], [0.2, -0.25], [-0.2, 0.3], [0.22, 0.8], [0, 1.5]];

  static draw(ctx, radius, { turn = 0, eyes = 0 } = {}) {
    const facing = Math.cos(turn);
    const wide = Math.max(0.06, Math.abs(facing));
    ctx.save();
    ctx.scale(radius, radius);
    ctx.lineJoin = 'round';
    ctx.save();
    ctx.translate(Math.sin(turn) * Math.sign(facing || 1) * THICK, 0.03);
    TotemArt.body(ctx, wide, COLORS.dark);
    ctx.restore();
    TotemArt.body(ctx, wide, TotemArt.paint(ctx));
    ctx.scale(wide, 1);
    TotemArt.carve(ctx, facing >= 0);
    ctx.restore();
    if (eyes > 0 && facing > 0) TotemArt.shine(ctx, radius, eyes);
  }

  static body(ctx, wide, fill) {
    ctx.save();
    ctx.scale(wide, 1);
    ItemIcon.trace(ctx, TOTEM, 0, 0, 1);
    ctx.restore();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 0.09;
    ctx.stroke();
  }

  static paint(ctx) {
    const gradient = ctx.createLinearGradient(-0.5, -1.2, 0.5, 1.25);
    gradient.addColorStop(0, COLORS.light);
    gradient.addColorStop(0.4, COLORS.body);
    gradient.addColorStop(1, COLORS.shade);
    return gradient;
  }

  static carve(ctx, front) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLORS.shade;
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      for (let index = 0; index < FACE.feathers; index++) {
        const y = -0.56 + index * 0.18;
        ctx.moveTo(side * 0.68, y + 0.06);
        ctx.lineTo(side * (1.04 - index * 0.03), y - 0.06);
      }
    }
    ctx.moveTo(-0.5, 0.95);
    ctx.lineTo(0.5, 0.95);
    ctx.moveTo(0, 0.97);
    ctx.lineTo(0, 1.18);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(...FACE.band);
    ctx.fillRect(FACE.band[0], 0.72, FACE.band[2], 0.1);
    ctx.fillStyle = COLORS.line;
    if (front) TotemArt.features(ctx);
    ctx.restore();
  }

  static features(ctx) {
    ctx.beginPath();
    FACE.brow.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    for (const side of [-1, 1]) {
      ctx.moveTo(side * 0.27 + 0.15, -0.4);
      ctx.arc(side * 0.27, -0.4, 0.15, 0, TAU);
    }
    ctx.rect(-0.26, -0.14, 0.52, 0.12);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0.5 - FACE.gem);
    ctx.lineTo(FACE.gem, 0.5);
    ctx.lineTo(0, 0.5 + FACE.gem);
    ctx.lineTo(-FACE.gem, 0.5);
    ctx.closePath();
    ctx.fillStyle = COLORS.gold;
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 0.05;
    ctx.stroke();
  }

  static shine(ctx, radius, share) {
    for (const side of [-1, 1]) {
      const [x, y] = [side * 0.27 * radius, -0.4 * radius];
      GlowDisc.render(ctx, x, y, EYES.size * 1.6 * share, COLORS.light, 0.9 * share);
      ctx.fillStyle = EYES.color;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * 0.12, radius * 0.12 * share, 0, 0, TAU);
      ctx.fill();
    }
  }

  static split(ctx, radius, share) {
    if (share <= 0) return;
    const { width, color } = TOTEM_SCENE.crack;
    const { crack } = TotemArt;
    const reach = share * (crack.length - 1);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    crack.forEach(([x, y], index) => {
      const part = Math.min(1, reach - index + 1);
      if (part <= 0) return;
      const [fromX, fromY] = crack[Math.max(0, index - 1)];
      ctx.lineTo((fromX + (x - fromX) * part) * radius * 0.86, (fromY + (y - fromY) * part) * radius * 0.86);
    });
    ctx.strokeStyle = TOTEM.color;
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = width * 3.4;
    ctx.stroke();
    ctx.globalAlpha /= 0.55;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  }

  static half(ctx, radius, side) {
    const far = radius * 3;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(side * far, -far);
    ctx.lineTo(TotemArt.crack[0][0] * radius, -far);
    TotemArt.crack.forEach(([x, y]) => ctx.lineTo(x * radius, y * radius));
    ctx.lineTo(TotemArt.crack.at(-1)[0] * radius, far);
    ctx.lineTo(side * far, far);
    ctx.closePath();
    ctx.clip();
    TotemArt.draw(ctx, radius, { eyes: 1 });
    ctx.restore();
  }
}
