import { CONFIG } from '../data/config.js';

export class KeyCap {
  static width(ctx, label) {
    const { size } = CONFIG.tutorial.keyCap;
    ctx.font = `bold 14px ${CONFIG.theme.font}`;
    return Math.max(size, ctx.measureText(label).width + 18);
  }

  static render(ctx, centerX, centerY, label, { pending, time, flashing }) {
    const { size, radius, pulse } = CONFIG.tutorial.keyCap;
    const { theme } = CONFIG;
    const width = KeyCap.width(ctx, label);
    const scale = pending ? 1 + (pulse.scale - 1) * (0.5 + 0.5 * Math.sin(Math.PI * 2 * pulse.frequency * time)) : 1;
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.roundRect(-width / 2, -size / 2, width, size, radius);
    ctx.fillStyle = flashing ? '#ffffff' : theme.text;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = theme.outline;
    ctx.stroke();
    ctx.fillStyle = flashing ? theme.text : theme.textInverse;
    ctx.font = `bold 14px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }
}
