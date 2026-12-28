import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { Smoothness } from '../../systems/Smoothness.js';

const TAU = Math.PI * 2;
const { radius, arms, wound, rings, dark, foam } = KIYO_FEEL.whirl;
const STEPS = 22;

export class Whirlpool {
  static render(ctx, { x, y, strength, turn }) {
    if (strength <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    const reach = radius * (0.35 + 0.65 * strength);
    Whirlpool.funnel(ctx, reach, strength);
    ctx.fillStyle = foam;
    const count = Smoothness.look.glitter ? arms : 3;
    for (let arm = 0; arm < count; arm++) Whirlpool.arm(ctx, reach, turn + (arm / count) * TAU, strength);
    ctx.restore();
  }

  static funnel(ctx, reach, strength) {
    ctx.fillStyle = dark;
    for (let ring = 0; ring < rings; ring++) {
      ctx.globalAlpha = 0.17 * strength;
      ctx.beginPath();
      ctx.arc(0, 0, reach * (1 - ring / rings) ** 1.25, 0, TAU);
      ctx.fill();
    }
  }

  static arm(ctx, reach, from, strength) {
    const point = (share, lag) => {
      const away = reach * (0.07 + 0.93 * share);
      const angle = from - wound * share ** 0.62 - lag;
      return [Math.cos(angle) * away, Math.sin(angle) * away];
    };
    ctx.globalAlpha = 0.5 * strength;
    ctx.beginPath();
    for (let step = 0; step <= STEPS; step++) ctx.lineTo(...point(step / STEPS, 0));
    for (let step = STEPS; step >= 0; step--) ctx.lineTo(...point(step / STEPS, 0.2 * Math.sin(Math.PI * (step / STEPS)) + 0.02));
    ctx.closePath();
    ctx.fill();
  }
}
