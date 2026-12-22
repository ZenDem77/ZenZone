import { CONFIG } from '../data/config.js';

export class WadeRenderer {
  static get settings() {
    return CONFIG.water.wade;
  }

  static renderUnder(ctx, entity, blend, time) {
    const { shadow, collar } = WadeRenderer.settings;
    const { x, y, radius } = entity;
    ctx.save();
    ctx.globalAlpha = shadow.opacity * blend;
    ctx.fillStyle = shadow.color;
    ctx.beginPath();
    ctx.arc(x + shadow.offset, y + shadow.offset, radius * shadow.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = collar.opacity * blend;
    ctx.strokeStyle = collar.color;
    ctx.lineWidth = collar.lineWidth;
    ctx.beginPath();
    for (let step = 0; step <= collar.steps; step++) {
      const angle = (step / collar.steps) * Math.PI * 2;
      const reach = radius + collar.gap + Math.sin(angle * 4 + time * collar.rate) * collar.wobble + Math.sin(angle * 7 - time * collar.rate) * collar.wobble * 0.5;
      ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  static renderOver(ctx, entity, blend, time) {
    const { waterline } = WadeRenderer.settings;
    const { x, y, radius } = entity;
    const level = y + radius * (1 - blend * waterline.share);
    const surface = (offset) => level + Math.sin(offset * waterline.frequency + time * waterline.rate) * waterline.height;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius + waterline.margin, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    for (let step = 0; step <= waterline.steps; step++) {
      const offset = (step / waterline.steps) * 2 - 1;
      ctx.lineTo(x + offset * (radius + waterline.margin), surface(offset));
    }
    ctx.globalAlpha = waterline.foamOpacity * blend;
    ctx.strokeStyle = waterline.foam;
    ctx.lineWidth = waterline.lineWidth;
    ctx.stroke();
    ctx.lineTo(x + radius * 2, y + radius * 2);
    ctx.lineTo(x - radius * 2, y + radius * 2);
    ctx.closePath();
    ctx.globalAlpha = waterline.opacity * blend;
    ctx.fillStyle = waterline.color;
    ctx.fill();
    ctx.restore();
  }
}
