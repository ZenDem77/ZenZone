import { CONFIG } from '../data/config.js';

export class GroundLight {
  static render(ctx, x, y, radius, { color, opacity }) {
    const reach = radius * CONFIG.mapVisuals.groundLight.reach;
    const gradient = ctx.createRadialGradient(x, y, radius * CONFIG.mapVisuals.groundLight.core, x, y, reach);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, `${color}00`);
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, reach, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
