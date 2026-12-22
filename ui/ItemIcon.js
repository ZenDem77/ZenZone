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
    if (item.shape === 'hexa') ItemIcon.drawFacets(ctx, x, y, radius);
    ctx.restore();
  }

  static drawFacets(ctx, x, y, r) {
    const { hexaCore } = CONFIG.itemDrops;
    const corner = (index, scale) => {
      const angle = Math.PI / 6 + (index * Math.PI) / 3;
      return [x + Math.cos(angle) * r * scale, y + Math.sin(angle) * r * 1.25 * scale];
    };
    ctx.fillStyle = hexaCore;
    ctx.beginPath();
    for (let index = 0; index < 6; index++) ctx.lineTo(...corner(index, 0.52));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hexaCore;
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.beginPath();
    for (let index = 0; index < 6; index++) {
      ctx.moveTo(...corner(index, 0.52));
      ctx.lineTo(...corner(index, 0.92));
    }
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(...corner(3, 0.45));
    ctx.lineTo(...corner(4, 0.45));
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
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
    if (item.shape === 'hexagon' || item.shape === 'hexa') {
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
