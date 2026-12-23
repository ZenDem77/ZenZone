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

  static pull(ctx, { x, y }, time, share, opacity = 1) {
    const { near, far, width, rate, color, core, glow } = OMEN;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    GlowDisc.render(ctx, x, y, glow * (0.7 + 0.5 * share), color, 0.5 * share * opacity);
    ctx.lineCap = 'round';
    for (const streak of STREAKS) {
      const life = (time * rate + streak.phase) % 1;
      const outer = far * streak.reach * (1 - life) ** 1.6 + near * 0.8;
      const length = (24 + 130 * life) * streak.size;
      const cos = Math.cos(streak.angle);
      const sin = Math.sin(streak.angle);
      ctx.globalAlpha = share * Math.sin(life * Math.PI) * 0.9 * opacity;
      ctx.strokeStyle = life > 0.6 ? core : color;
      ctx.lineWidth = width * streak.size;
      ctx.beginPath();
      ctx.moveTo(x + cos * outer, y + sin * outer);
      ctx.lineTo(x + cos * (outer + length), y + sin * (outer + length));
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
