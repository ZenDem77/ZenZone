import { AREAS } from '../../data/areas.js';
import { CONFIG } from '../../data/config.js';
import { CROSSING, VISTAS } from '../../data/crossing.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { Easing } from '../Easing.js';

const TAU = Math.PI * 2;

export class CrossingTitle {
  constructor({ from, to, name, step }) {
    this.from = from;
    this.to = to;
    this.name = name;
    this.step = step;
  }

  render(ctx, time) {
    const { start, fadeIn, y, size, rise, outline, outlineWidth, color, step } = CROSSING.title;
    const shown = Easing.out(Easing.clamp01((time - start) / fadeIn));
    if (shown <= 0) return;
    ctx.save();
    ctx.globalAlpha = shown;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    const write = (text, top, textSize, fill) => {
      ctx.font = `bold ${textSize}px ${CONFIG.theme.font}`;
      ctx.lineWidth = (outlineWidth * textSize) / size + 3;
      ctx.strokeText(text, CONFIG.canvas.width / 2, top + rise * (1 - shown));
      ctx.fillStyle = fill;
      ctx.fillText(text, CONFIG.canvas.width / 2, top + rise * (1 - shown));
    };
    write(this.name, y, size, color);
    write(this.step, step.y, step.size, step.color);
    this.renderChain(ctx, time);
    ctx.restore();
  }

  spot(world) {
    const { y, gap } = CROSSING.chain;
    return { x: CONFIG.canvas.width / 2 + (world - (AREAS.length + 1) / 2) * gap, y };
  }

  renderChain(ctx, time) {
    const { start, travel, line, radius, glow, pop } = CROSSING.chain;
    const share = Easing.inOut(Easing.clamp01((time - start) / travel));
    const [first, last] = [this.spot(1), this.spot(AREAS.length)];
    const alpha = ctx.globalAlpha;
    ctx.strokeStyle = CROSSING.title.outline;
    ctx.lineWidth = line.width + 5;
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.globalAlpha = alpha * line.opacity;
    ctx.strokeStyle = line.color;
    ctx.lineWidth = line.width;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    const from = this.spot(this.from);
    const to = this.spot(this.to);
    const x = from.x + (to.x - from.x) * share;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(x, from.y);
    ctx.stroke();
    AREAS.forEach(({ id }, index) => {
      const world = index + 1;
      const reached = world <= this.from || (world === this.to && share === 1);
      const swell = world === this.to && share === 1 ? 1 + 0.35 * (1 - Easing.clamp01((time - start - travel) / pop)) : 1;
      this.renderGlobe(ctx, this.spot(world), VISTAS[id], radius * swell, reached);
    });
    GlowDisc.render(ctx, x, from.y, glow, '#fff3c9', alpha * (0.5 + 0.2 * Math.sin(time * 7)));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, from.y - radius - 13 - 4 * Math.sin(time * 5), 5, 0, TAU);
    ctx.fill();
  }

  renderGlobe(ctx, { x, y }, { sky, ground, glow }, radius, reached) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fillStyle = sky[1];
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = ground.color;
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.9, radius * 1.3, radius * 0.85, 0, 0, TAU);
    ctx.fill();
    if (!reached) {
      ctx.globalAlpha *= 1 - CROSSING.chain.dim;
      ctx.fillStyle = CROSSING.fill;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.strokeStyle = reached ? glow : '#8d86a8';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
}
