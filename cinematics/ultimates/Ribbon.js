export class Ribbon {
  static render(ctx, pointAt, { from, to, width, colors, opacity = 1, steps = 28 }) {
    if (to - from < 1e-3 || opacity <= 0) return;
    const spine = Array.from({ length: steps + 1 }, (_, index) => pointAt(from + ((to - from) * index) / steps));
    ctx.save();
    ctx.globalAlpha *= opacity * 0.35;
    Ribbon.fill(ctx, spine, width * 2.4, colors.deep);
    ctx.globalAlpha /= 0.35;
    Ribbon.fill(ctx, spine, width, colors.mid);
    Ribbon.fill(ctx, spine, width * 0.45, colors.core);
    ctx.restore();
  }

  static fill(ctx, spine, width, color) {
    const last = spine.length - 1;
    const edge = (index, side) => {
      const before = spine[Math.max(0, index - 1)];
      const after = spine[Math.min(last, index + 1)];
      const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
      const t = index / last;
      const half = (width / 2) * Math.sin(Math.PI * t ** 1.7) * side;
      return [spine[index].x - ((after.y - before.y) / length) * half, spine[index].y + ((after.x - before.x) / length) * half];
    };
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let index = 0; index <= last; index++) ctx.lineTo(...edge(index, 1));
    for (let index = last; index >= 0; index--) ctx.lineTo(...edge(index, -1));
    ctx.closePath();
    ctx.fill();
  }

  static line(ctx, a, b, { share = 1, width, colors, opacity = 1 }) {
    Ribbon.render(ctx, (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }), { from: 0, to: share, width, colors, opacity, steps: 16 });
  }
}
