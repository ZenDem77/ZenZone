import { LAKE_DRESSING } from '../../data/kiyo/dressing.js';
import { ShedSkin } from './ShedSkin.js';

const TAU = Math.PI * 2;

export class LakeArt {
  static paint(ctx, lake) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    LakeArt.bones(ctx, lake);
    LakeArt.trunks(ctx, lake);
    LakeArt.abyss(ctx, lake);
    ShedSkin.paint(ctx, LakeArt.spot(lake, LAKE_DRESSING.shed.angle, LAKE_DRESSING.shed.out));
    ctx.restore();
  }

  static spot(lake, angle, out) {
    const reach = lake.radiusAt(angle) + out;
    return { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach };
  }

  static abyss(ctx, lake) {
    const { steps, from, to, opacity, shades, ledge } = LAKE_DRESSING.abyss;
    ctx.globalAlpha = opacity;
    for (let step = 0; step < steps; step++) {
      const share = step / (steps - 1);
      const inset = from + (to - from) * share ** 1.15;
      ctx.fillStyle = shades[Math.min(shades.length - 1, Math.floor(share * shades.length))];
      lake.trace(ctx, (angle) => -inset + Math.sin(angle * 7 + step * 0.4) * 9 + Math.sin(angle * 13 - step * 0.7) * 5);
      ctx.fill();
    }
    ctx.strokeStyle = ledge.color;
    ctx.lineWidth = ledge.line;
    ctx.globalAlpha = ledge.opacity;
    for (const inset of ledge.at) {
      lake.trace(ctx, (angle) => -inset + Math.sin(angle * 9 + inset) * ledge.wobble + Math.sin(angle * 17 + inset * 2) * ledge.wobble * 0.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  static veil(ctx, lake) {
    const { color, opacity, inner, middle, share } = LAKE_DRESSING.abyss.veil;
    const reach = lake.maxRadius;
    const depth = ctx.createRadialGradient(lake.x, lake.y, reach * inner, lake.x, lake.y, reach);
    depth.addColorStop(0, color);
    depth.addColorStop(middle, `${color}${Math.round(share * 255).toString(16).padStart(2, '0')}`);
    depth.addColorStop(1, `${color}00`);
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = depth;
    lake.trace(ctx, 0);
    ctx.fill();
    ctx.restore();
  }

  static limb(ctx, length, from, to) {
    ctx.beginPath();
    ctx.moveTo(0, -from);
    ctx.quadraticCurveTo(length * 0.5, -from * 0.72, length, -to);
    ctx.lineTo(length + to * 1.6, 0);
    ctx.lineTo(length, to);
    ctx.quadraticCurveTo(length * 0.5, from * 0.86, 0, from);
    ctx.closePath();
    ctx.fill();
  }

  static trunk(ctx, { length, width, branches }) {
    branches.forEach(([at, lean, reach]) => {
      ctx.save();
      ctx.translate(length * at, 0);
      ctx.rotate(lean);
      LakeArt.limb(ctx, reach, width * 0.26, 1.6);
      ctx.restore();
    });
    LakeArt.limb(ctx, length, width / 2, 4);
  }

  static trunks(ctx, lake) {
    const { wood, dark, light, shadow, list, wet, wetOpacity, soak } = LAKE_DRESSING.trunks;
    for (const log of list) {
      const { angle, out, turn, length, width } = log;
      const { x, y } = LakeArt.spot(lake, angle, out);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + Math.PI + turn);
      ctx.save();
      ctx.translate(5, 9);
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = shadow;
      LakeArt.trunk(ctx, log);
      ctx.restore();
      ctx.fillStyle = wood;
      LakeArt.trunk(ctx, log);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 2;
      for (const across of [-0.2, 0.12, 0.3]) {
        ctx.beginPath();
        ctx.moveTo(6, width * across);
        ctx.quadraticCurveTo(length * 0.4, width * across * 0.5, length * 0.86, width * across * 0.2);
        ctx.stroke();
      }
      ctx.strokeStyle = light;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(4, -width * 0.36);
      ctx.quadraticCurveTo(length * 0.5, -width * 0.3, length * 0.8, -4);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(0, 0, width * 0.2, width * 0.5, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = wet;
    ctx.globalAlpha = wetOpacity;
    soak.forEach((inset) => {
      lake.trace(ctx, -inset);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  static bones(ctx, lake) {
    const { angle, inset, turn, ribs, gap, reach, line, color, shade, opacity, skull } = LAKE_DRESSING.bones;
    const { x, y } = LakeArt.spot(lake, angle, -inset);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + turn);
    ctx.globalAlpha = opacity;
    for (const [tone, dx, dy] of [[shade, 3, 4], [color, 0, 0]]) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.strokeStyle = tone;
      ctx.fillStyle = tone;
      ctx.lineWidth = line;
      ctx.beginPath();
      ctx.moveTo(-ribs * gap * 0.62, 0);
      ctx.quadraticCurveTo(0, -9, ribs * gap * 0.55, 3);
      ctx.stroke();
      ctx.lineWidth = line * 0.7;
      for (let index = 0; index < ribs; index++) {
        const along = (index - (ribs - 1) / 2) * gap;
        const long = reach * Math.sin(((index + 1.4) / (ribs + 1.4)) * Math.PI);
        for (const side of [-1, 1]) {
          const broken = (index * 3 + (side > 0 ? 1 : 0)) % 7 === 0 ? 0.45 : 1;
          ctx.beginPath();
          ctx.moveTo(along, 0);
          ctx.quadraticCurveTo(along + 16, side * long * 0.7 * broken, along - 5, side * long * broken);
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.ellipse(ribs * gap * 0.55 + skull * 0.9, 5, skull, skull * 0.62, 0.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
