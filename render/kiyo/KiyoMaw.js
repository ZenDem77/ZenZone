import { KIYO_BODY } from '../../data/kiyo/body.js';

const TAU = Math.PI * 2;
const { colors, maw } = KIYO_BODY;

export class KiyoMaw {
  static openAt(time, hitAt) {
    const { before, open, shut } = maw;
    const age = time - hitAt;
    if (age < -before) return 0;
    if (age < open) return 1;
    return Math.max(0, 1 - (age - open) / shut);
  }

  static below(ctx, { x, y, angle, time }, share) {
    const grown = Math.max(0, share - 0.25) / 0.75;
    if (grown <= 0) return;
    const size = maw.size * (0.35 + 0.6 * grown);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = colors.shadow;
    [1.18, 1.08, 0.98].forEach((width) => {
      ctx.globalAlpha = 0.34 * grown;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * width, size * width * 0.94, 0, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 0.5 * grown;
    ctx.fillStyle = colors.gum;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.8, size * 0.74, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.85 * grown;
    KiyoMaw.throat(ctx, size, 0.94);
    ctx.globalAlpha = 0.55 * grown * grown;
    KiyoMaw.teeth(ctx, size, 0.94, 0.7 + 0.1 * Math.sin(time * 14));
    ctx.restore();
  }

  static draw(ctx, { x, y, angle }, open) {
    if (open <= 0) return;
    const { size } = maw;
    const tall = 0.12 + 0.88 * open;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = colors.shadow;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.ellipse(10, 20, size * 1.16, size * 1.16 * tall, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    [[colors.edge, 1.2], [colors.base, 1.16], [colors.middle, 1.08], [colors.low, 1], [colors.gum, 0.9]].forEach(([color, width]) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * width, size * width * tall, 0, 0, TAU);
      ctx.fill();
    });
    KiyoMaw.throat(ctx, size, tall);
    KiyoMaw.teeth(ctx, size, tall, 1);
    ctx.strokeStyle = colors.gleam;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 1.11, size * 1.11 * tall, 0, Math.PI * 1.1, Math.PI * 1.6);
    ctx.stroke();
    ctx.restore();
  }

  static throat(ctx, size, tall) {
    const depth = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.72);
    depth.addColorStop(0, '#000000');
    depth.addColorStop(0.6, colors.throat);
    depth.addColorStop(1, colors.gum);
    ctx.fillStyle = depth;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.72, size * 0.72 * tall, 0, 0, TAU);
    ctx.fill();
  }

  static teeth(ctx, size, tall, long) {
    const { teeth, tooth } = maw;
    ctx.fillStyle = colors.fang;
    ctx.strokeStyle = colors.fangShade;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let index = 0; index < teeth * 2; index++) {
      const angle = ((index + 0.5) / (teeth * 2)) * TAU;
      const big = Math.abs(Math.sin(angle)) > 0.93 ? 1.9 : 1 - 0.35 * (index % 2);
      const from = size * 0.88;
      const to = from - tooth * big * long;
      const half = 0.052 + 0.02 * (big > 1.5 ? 1 : 0);
      const at = (reach, turn) => [Math.cos(angle + turn) * reach, Math.sin(angle + turn) * reach * tall];
      ctx.moveTo(...at(from, -half));
      ctx.quadraticCurveTo(...at((from + to) / 2, -half * 0.2), ...at(to, half * 1.2));
      ctx.quadraticCurveTo(...at((from + to) / 2, half * 1.1), ...at(from, half));
    }
    ctx.fill();
    ctx.stroke();
  }
}
