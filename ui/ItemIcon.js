import { CONFIG } from '../data/config.js';
import { rarityColor } from '../data/items.js';

export class ItemIcon {
  static draw(ctx, item, x, y, radius) {
    const { outline, outlineWidth } = CONFIG.itemDrops;
    ctx.save();
    ctx.fillStyle = rarityColor(item);
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
    ItemIcon.trace(ctx, item, x, y, radius);
    ctx.fill();
    ctx.stroke();
    if (item.shape === 'core') {
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  static trace(ctx, item, x, y, r) {
    ctx.beginPath();
    if (item.shape === 'diamond') {
      ctx.moveTo(x, y - r * 1.3);
      ctx.lineTo(x + r * 0.8, y);
      ctx.lineTo(x, y + r * 1.3);
      ctx.lineTo(x - r * 0.8, y);
      ctx.closePath();
      return;
    }
    if (item.shape === 'hexagon') {
      for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 6 + (i * Math.PI) / 3;
        ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r * 1.25);
      }
      ctx.closePath();
      return;
    }
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
}
