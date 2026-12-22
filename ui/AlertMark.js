import { CONFIG } from '../data/config.js';
import { GuideEasing } from '../guide/GuideEasing.js';

export class AlertMark {
  static render(ctx, x, y, radius, angle, elapsed, duration) {
    const settings = CONFIG.alertMark;
    const side = Math.cos(angle) >= 0 ? 1 : -1;
    const toRadians = Math.PI / 180;
    const rise = Math.atan2(-Math.sin(angle), Math.abs(Math.cos(angle)));
    const elevation = Math.min(settings.maxElevation * toRadians, Math.max(settings.minElevation * toRadians, rise));
    const distance = radius + settings.offset;
    const anchorX = x + side * Math.cos(elevation) * distance;
    const anchorY = y - Math.sin(elevation) * distance;
    const pop = GuideEasing.clamp(elapsed / settings.pop.duration);
    const scale = GuideEasing.outBack(pop, settings.pop.overshoot);
    const alpha = GuideEasing.clamp((duration - elapsed) / settings.fadeOut);
    if (scale <= 0 || alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(anchorX, anchorY);
    ctx.rotate(side * settings.lean * toRadians);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    [-1, 1].forEach((offset) => AlertMark.traceBang(ctx, offset * settings.spacing / 2, settings));
    ctx.strokeStyle = settings.outline;
    ctx.lineWidth = settings.outlineWidth * 2;
    ctx.stroke();
    ctx.fillStyle = settings.color;
    ctx.fill();
    ctx.restore();
  }

  static traceBang(ctx, centerX, settings) {
    const { height, barTop, barBottom, dotRadius, dotGap } = settings;
    const top = -height / 2;
    const dotY = height / 2 - dotRadius;
    const barEnd = dotY - dotRadius - dotGap;
    ctx.moveTo(centerX - barTop / 2, top);
    ctx.lineTo(centerX + barTop / 2, top);
    ctx.lineTo(centerX + barBottom / 2, barEnd);
    ctx.lineTo(centerX - barBottom / 2, barEnd);
    ctx.closePath();
    ctx.moveTo(centerX + dotRadius, dotY);
    ctx.arc(centerX, dotY, dotRadius, 0, Math.PI * 2);
  }
}
