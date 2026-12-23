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
    const facets = CONFIG.itemDrops.facets[item.shape];
    if (facets) ItemIcon.drawFacets(ctx, x, y, radius, facets);
    if (item.shape === 'totem') ItemIcon.drawFace(ctx, x, y, radius);
    ctx.restore();
  }

  static drawFace(ctx, x, y, r) {
    ctx.fillStyle = CONFIG.itemDrops.outline;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(x + side * r * 0.28 + r * 0.14, y - r * 0.45);
      ctx.arc(x + side * r * 0.28, y - r * 0.45, r * 0.14, 0, Math.PI * 2);
    }
    ctx.rect(x - r * 0.3, y - r * 0.08, r * 0.6, r * 0.16);
    ctx.rect(x - r * 0.55, y + r * 0.42, r * 1.1, r * 0.14);
    ctx.fill();
  }

  static corner(x, y, r, { sides, stretch }, index, scale = 1) {
    const angle = -Math.PI / 2 + (index / sides) * Math.PI * 2;
    return [x + Math.cos(angle) * r * scale, y + Math.sin(angle) * r * stretch * scale];
  }

  static drawFacets(ctx, x, y, r, facets) {
    const { sides, core } = facets;
    const corner = (index, scale) => ItemIcon.corner(x, y, r, facets, index, scale);
    ctx.fillStyle = core;
    ctx.beginPath();
    for (let index = 0; index < sides; index++) ctx.lineTo(...corner(index, 0.52));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = core;
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.beginPath();
    for (let index = 0; index < sides; index++) {
      ctx.moveTo(...corner(index, 0.52));
      ctx.lineTo(...corner(index, 0.92));
    }
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(...corner(sides - 1, 0.45));
    ctx.lineTo(...corner(0, 0.45));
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
    const facets = CONFIG.itemDrops.facets[item.shape];
    if (facets) {
      for (let index = 0; index < facets.sides; index++) ctx.lineTo(...ItemIcon.corner(x, y, r, facets, index));
      ctx.closePath();
      return;
    }
    if (item.shape === 'totem') {
      [[-0.55, -1.2], [0.55, -1.2], [0.6, -0.6], [1.15, -0.85], [1.05, -0.1], [0.6, 0.1], [0.65, 1.25], [-0.65, 1.25], [-0.6, 0.1], [-1.05, -0.1], [-1.15, -0.85], [-0.6, -0.6]].forEach(([dx, dy]) => ctx.lineTo(x + dx * r, y + dy * r));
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
