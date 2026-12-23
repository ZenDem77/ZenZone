import { CONFIG } from '../data/config.js';

export class RisingText {
  static render(ctx, label, x, y, age, { color, outline, outlineWidth = 3, size, rise, duration, fadeFrom = 0 }) {
    if (age < 0 || age > duration) return;
    const progress = age / duration;
    const height = y - rise * progress;
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, progress - fadeFrom) / (1 - fadeFrom);
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = outlineWidth;
    ctx.strokeStyle = outline;
    ctx.fillStyle = color;
    ctx.strokeText(label, x, height);
    ctx.fillText(label, x, height);
    ctx.restore();
  }
}
