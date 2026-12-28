import { CONFIG } from '../data/config.js';
import { rarityColor } from '../data/items.js';
import { LuckLeaf } from '../render/LuckLeaf.js';
import { MeatRenderer } from '../render/MeatRenderer.js';

export class ItemIcon {
  static drawings = {
    clover: (ctx, radius) => {
      ctx.translate(0, -radius * 0.12);
      LuckLeaf.clover(ctx, radius * 1.05);
    },
    bait: (ctx, radius) => {
      ctx.rotate(-0.6);
      MeatRenderer.piece(ctx, radius * 0.92, 1);
    },
  };

  static draw(ctx, item, x, y, radius) {
    const { outline, outlineWidth } = CONFIG.itemDrops;
    ctx.save();
    if (ItemIcon.drawings[item.shape]) {
      ctx.translate(x, y);
      ItemIcon.drawings[item.shape](ctx, radius);
      ctx.restore();
      return;
    }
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
    ItemIcon.details[item.shape]?.(ctx, x, y, radius, item);
    ctx.restore();
  }

  static outlines = {
    blossom: Array.from({ length: 40 }, (_, index) => {
      const angle = (index / 40) * Math.PI * 2 - Math.PI / 2;
      const reach = 0.62 + 0.62 * Math.abs(Math.cos(angle * 2.5 + Math.PI * 1.25));
      return [Math.cos(angle) * reach, Math.sin(angle) * reach];
    }),
    waystone: [[-0.1, -1.4], [0.68, -0.5], [0.55, 0.75], [0, 1.3], [-0.68, 0.55], [-0.72, -0.6]],
    campfire: [[0, -1.35], [0.5, -0.55], [0.72, 0.2], [0.42, 0.75], [1.1, 0.72], [1.1, 1.1], [-1.1, 1.1], [-1.1, 0.72], [-0.42, 0.75], [-0.72, 0.2], [-0.35, -0.3]],
    gateKey: [
      ...Array.from({ length: 21 }, (_, index) => {
        const angle = 1.88 + (index / 20) * (Math.PI * 2 - 0.62);
        return [Math.cos(angle) * 0.78, Math.sin(angle) * 0.78 - 0.6];
      }),
      [0.2, 0.42], [0.72, 0.42], [0.72, 0.74], [0.42, 0.74], [0.42, 0.94], [0.8, 0.94], [0.8, 1.3], [-0.22, 1.3],
    ],
    whistle: [[-1.25, -0.5], [0.35, -0.62], [0.95, -0.25], [1.1, 0.35], [0.75, 0.9], [0.1, 0.95], [-0.3, 0.5], [-0.38, 0.02], [-1.25, 0]],
  };

  static details = {
    blossom: (ctx, x, y, r) => {
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    },
    waystone: (ctx, x, y, r) => {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, r * 0.16);
      ctx.beginPath();
      ctx.arc(x, y - r * 0.1, r * 0.26, 0, Math.PI * 2);
      ctx.moveTo(x, y + r * 0.2);
      ctx.lineTo(x, y + r * 0.7);
      ctx.stroke();
    },
    campfire: (ctx, x, y, r) => {
      ctx.fillStyle = '#7a4a2c';
      ctx.fillRect(x - r * 1.02, y + r * 0.78, r * 2.04, r * 0.26);
      ctx.fillStyle = '#fff1b8';
      ctx.beginPath();
      ctx.ellipse(x, y + r * 0.25, r * 0.28, r * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    gateKey: (ctx, x, y, r, { rank }) => {
      ctx.fillStyle = CONFIG.itemDrops.outline;
      ctx.font = `bold ${r * 1.15}px ${CONFIG.theme.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rank, x, y - r * 0.56);
    },
    coin: (ctx, x, y, r) => {
      ctx.strokeStyle = '#9a6a22';
      ctx.lineWidth = Math.max(1, r * 0.14);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#9a6a22';
      ctx.beginPath();
      for (let point = 0; point < 8; point++) {
        const angle = (point / 8) * Math.PI * 2 - Math.PI / 2;
        const size = r * (point % 2 ? 0.16 : 0.52);
        ctx.lineTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
      }
      ctx.fill();
    },
    whistle: (ctx, x, y, r) => {
      ctx.fillStyle = CONFIG.itemDrops.outline;
      ctx.beginPath();
      ctx.arc(x + r * 0.34, y + r * 0.2, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - r * 0.62, y - r * 0.56, r * 0.2, r * 0.32);
    },
  };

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
    if (ItemIcon.outlines[item.shape]) {
      ItemIcon.outlines[item.shape].forEach(([dx, dy]) => ctx.lineTo(x + dx * r, y + dy * r));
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
