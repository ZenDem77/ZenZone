const TAU = Math.PI * 2;
const NUDGE = 0.01;

export class ChainLine {
  static link(ctx, x, y, angle, size, flat, { color, ink }) {
    ctx.beginPath();
    ctx.ellipse(x, y, size, size * (flat ? 0.34 : 0.62), angle, 0, TAU);
    for (const [shade, share] of [[ink, 0.95], [color, 0.44]]) {
      ctx.strokeStyle = shade;
      ctx.lineWidth = size * share;
      ctx.stroke();
    }
  }

  static along(ctx, pointAt, count, size, colors, { from = 0, to = 1 } = {}) {
    for (let index = 0; index <= count; index++) {
      const t = from + ((to - from) * index) / count;
      const { x, y } = pointAt(t);
      const ahead = pointAt(Math.min(1, t + NUDGE));
      const behind = pointAt(Math.max(0, t - NUDGE));
      ChainLine.link(ctx, x, y, Math.atan2(ahead.y - behind.y, ahead.x - behind.x), size, index % 2 === 1, colors);
    }
  }

  static curve(a, middle, b) {
    return (t) => {
      const back = 1 - t;
      return { x: back * back * a.x + 2 * back * t * middle.x + t * t * b.x, y: back * back * a.y + 2 * back * t * middle.y + t * t * b.y };
    };
  }
}
