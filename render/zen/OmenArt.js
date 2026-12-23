import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { OMEN } from '../../data/zenUltimate.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../SeededRandom.js';

const random = new SeededRandom(OMEN.seed);
const STREAKS = Array.from({ length: OMEN.streaks }, () => ({ angle: random.range(0, Math.PI * 2), phase: random.next(), reach: random.range(0.5, 1), size: random.range(0.4, 1) }));

export class OmenArt {
  static render(ctx, spot, share, time) {
    OmenArt.veil(ctx, spot, share, OMEN.dim * Easing.out(share));
    OmenArt.pull(ctx, spot, time, share);
  }

  static veil(ctx, { x, y }, share, opacity) {
    if (opacity <= 0) return;
    const { width, height } = CONFIG.canvas;
    const { near, far, veil } = OMEN;
    const gradient = ctx.createRadialGradient(x, y, near, x, y, far + (1 - share) * far);
    gradient.addColorStop(0, `${veil}00`);
    gradient.addColorStop(1, veil);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = gradient;
    ctx.fillRect(-width / 2, -height / 2, width * 2, height * 2);
    ctx.restore();
  }

  static glow(share) {
    return { reach: OMEN.glow * (0.7 + 0.5 * share), opacity: 0.5 * share };
  }

  static lines(time) {
    const { near, far, width, rate, color, core } = OMEN;
    return STREAKS.map(({ angle, phase, reach, size }) => {
      const life = (time * rate + phase) % 1;
      const from = far * reach * (1 - life) ** 1.6 + near * 0.8;
      return { angle, from, to: from + (24 + 130 * life) * size, width: width * size, color: life > 0.6 ? core : color, opacity: Math.sin(life * Math.PI) * 0.9 };
    });
  }

  static pull(ctx, { x, y }, time, share) {
    const { reach, opacity } = OmenArt.glow(share);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    GlowDisc.render(ctx, x, y, reach, OMEN.color, opacity);
    ctx.lineCap = 'round';
    for (const line of OmenArt.lines(time)) {
      const cos = Math.cos(line.angle);
      const sin = Math.sin(line.angle);
      ctx.globalAlpha = share * line.opacity;
      ctx.strokeStyle = line.color;
      ctx.lineWidth = line.width;
      ctx.beginPath();
      ctx.moveTo(x + cos * line.from, y + sin * line.from);
      ctx.lineTo(x + cos * line.to, y + sin * line.to);
      ctx.stroke();
    }
    ctx.restore();
  }

  static line(ctx, text, share, opacity) {
    const { x, y, size, spread } = OMEN.line;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.letterSpacing = `${(spread * Easing.out(share)).toFixed(2)}px`;
    ctx.strokeStyle = OMEN.veil;
    ctx.lineWidth = 5;
    ctx.shadowColor = OMEN.color;
    ctx.shadowBlur = 18;
    ctx.strokeText(text, x, y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = OMEN.core;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
