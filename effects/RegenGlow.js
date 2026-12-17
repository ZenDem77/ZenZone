import { CONFIG } from '../data/config.js';

export class RegenGlow {
  static render(ctx, x, y, radius, strength, time) {
    if (strength <= 0) return;
    const { color, spread, opacity, pulseFrequency, pulseAmount, ringWidth, ringOpacity } = CONFIG.regenGlow;
    const pulse = 1 - pulseAmount + pulseAmount * (0.5 + 0.5 * Math.sin(2 * Math.PI * pulseFrequency * time));
    const outer = radius + spread * pulse;
    ctx.save();
    const gradient = ctx.createRadialGradient(x, y, radius * 0.5, x, y, outer);
    gradient.addColorStop(0, `${color}00`);
    gradient.addColorStop(0.6, color);
    gradient.addColorStop(1, `${color}00`);
    ctx.globalAlpha = opacity * strength * pulse;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, outer, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = ringOpacity * strength * pulse;
    ctx.strokeStyle = color;
    ctx.lineWidth = ringWidth;
    ctx.beginPath();
    ctx.arc(x, y, radius + spread * 0.5 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
