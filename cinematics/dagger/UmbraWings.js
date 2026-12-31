import { ChainLine } from '../../entities/dagger/ChainLine.js';

const CHAINS = [{ length: 70, links: 12 }, { length: 60, links: 11 }, { length: 44, links: 8 }];
const FOLDED = 0.35;

export class UmbraWings {
  static chain(side, order, time, open) {
    const breathe = Math.sin(time * 1.8 + order) * 0.07;
    const angle = Math.PI - side * (0.98 + order * 0.42 + breathe) * (FOLDED + (1 - FOLDED) * open);
    const reach = CHAINS[order].length * open;
    return (share) => {
      const distance = 20 + reach * share;
      const at = angle + side * share * share * 0.34;
      return { x: Math.cos(at) * distance, y: Math.sin(at) * distance };
    };
  }

  static render(ctx, { open, time, chain, edge, fill }) {
    if (open <= 0) return;
    for (const side of [1, -1]) {
      CHAINS.forEach(({ links }, order) => {
        const pointAt = UmbraWings.chain(side, order, time, open);
        ChainLine.along(ctx, pointAt, Math.max(2, Math.round(links * open)), 3.9, chain);
        const tip = pointAt(1);
        const before = pointAt(0.93);
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.rotate(Math.atan2(tip.y - before.y, tip.x - before.x));
        ctx.scale(open, open);
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(12, -5, 20, side * 6);
        ctx.quadraticCurveTo(9, 3, 0, 5);
        ctx.closePath();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
      });
    }
  }
}
