import { CONFIG } from '../../data/config.js';

const TAU = Math.PI * 2;

export class ZenFace {
  static octagon(ctx, x, y, radius, turn = Math.PI / 2) {
    for (let index = 0; index < 8; index++) {
      const angle = turn + (index / 8) * TAU;
      ctx[index ? 'lineTo' : 'moveTo'](x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.closePath();
  }

  static eye(ctx, side, size, open = 1) {
    const inner = { x: -side * size * 0.52, y: size * 0.16 };
    const outer = { x: side * size * 0.58, y: -size * 0.4 };
    const lid = 1 - open;
    ctx.moveTo(outer.x, outer.y + lid * size * 0.4);
    ctx.lineTo(inner.x, inner.y);
    ctx.bezierCurveTo(-side * size * 0.2, size * (0.16 + 0.4 * open), side * size * 0.36, size * (0.1 + 0.34 * open), outer.x, outer.y + lid * size * 0.4);
    ctx.closePath();
  }

  static eyes(ctx, x, y, radius, open = 1) {
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x + side * radius * 0.4, y + radius * 0.07);
      ZenFace.eye(ctx, side, radius * 0.5, open);
      ctx.restore();
    }
    ctx.fill();
  }

  static mouth(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.roundRect(x - radius * 0.13, y + radius * 0.44, radius * 0.26, radius * 0.075, radius * 0.035);
    ctx.fill();
  }

  static get settings() {
    return CONFIG.boss;
  }
}
