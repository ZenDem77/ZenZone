import { Easing } from '../../cinematics/Easing.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { STYLE_ART } from '../../data/zenStyle.js';

const { cut: CUT } = STYLE_ART;

export class CutArt {
  static fan(ctx, near, far, start, end) {
    ctx.beginPath();
    ctx.arc(0, 0, far, start, end);
    ctx.arc(0, 0, near, end, start, true);
    ctx.closePath();
  }

  static blade(ctx, near, far, angle, wide) {
    const steps = 14;
    const spot = (share, back) => {
      const reach = near + (far - near) * share;
      const turn = angle - CUT.lean * (1 - share) ** 1.5 - back * Math.sin(Math.PI * share ** 0.75);
      return [Math.cos(turn) * reach, Math.sin(turn) * reach];
    };
    ctx.beginPath();
    for (let index = 0; index <= steps; index++) ctx.lineTo(...spot(index / steps, 0));
    for (let index = steps; index >= 0; index--) ctx.lineTo(...spot(index / steps, wide));
    ctx.closePath();
  }

  static render(ctx, { x, y, radius: body }, { settings: { radius, arcDegrees }, angle, attackType }, progress) {
    const half = (arcDegrees * Math.PI) / 360;
    const near = body * CUT.near;
    const head = angle - half + half * 2 * Easing.clamp01(progress / CUT.done);
    const tail = angle - half + half * 2 * Easing.clamp01((progress - CUT.trail) / (1 - CUT.trail)) ** 1.3;
    const fade = 1 - Easing.clamp01((progress - CUT.done) / (1 - CUT.done)) ** 2;
    const alpha = ctx.globalAlpha;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    for (let layer = 0; layer < CUT.layers; layer++) {
      const from = tail + (head - tail) * (layer / CUT.layers);
      ctx.globalAlpha = alpha * fade * CUT.opacity;
      CutArt.fan(ctx, near, radius, from, head);
      ctx.fillStyle = layer === 0 ? CUT.deep[attackType] : CUT.glow[attackType];
      ctx.fill();
    }
    ctx.globalAlpha = alpha * fade;
    for (const [color, width] of [[ZEN_COLORS.ink, 11], [CUT.edge, 4]]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius - 3, tail, head);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    for (const [color, wide, outline] of [[CUT.glow[attackType], CUT.wide, true], [CUT.edge, CUT.wide * 0.5, false]]) {
      CutArt.blade(ctx, near, radius, head, wide * (1 - 0.5 * progress));
      if (outline) {
        ctx.strokeStyle = ZEN_COLORS.ink;
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }
}
