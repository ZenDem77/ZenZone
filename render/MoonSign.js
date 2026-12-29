const TAU = Math.PI * 2;

export class MoonSign {
  static draw(ctx, sign, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 0.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    MoonSign[sign](ctx);
    ctx.restore();
  }

  static lines(ctx, lines) {
    ctx.beginPath();
    lines.forEach((line) => line.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))));
    ctx.stroke();
  }

  static root(ctx) {
    MoonSign.lines(ctx, [[[0, -1], [0, 0.2]], [[0, -0.35], [-0.6, -0.85]], [[0, -0.1], [0.6, -0.6]], [[0, 0.2], [-0.75, 0.95]], [[0, 0.2], [0, 1]], [[0, 0.2], [0.75, 0.95]]]);
  }

  static sun(ctx) {
    ctx.beginPath();
    ctx.arc(0, 0, 0.42, 0, TAU);
    ctx.fill();
    MoonSign.lines(ctx, Array.from({ length: 8 }, (_, index) => {
      const angle = (index / 8) * TAU;
      return [[Math.cos(angle) * 0.66, Math.sin(angle) * 0.66], [Math.cos(angle), Math.sin(angle)]];
    }));
  }

  static fist(ctx) {
    ctx.beginPath();
    ctx.roundRect(-0.7, -0.5, 1.4, 1.1, 0.3);
    ctx.stroke();
    MoonSign.lines(ctx, [[[-0.35, -0.5], [-0.35, 0.1]], [[0, -0.5], [0, 0.1]], [[0.35, -0.5], [0.35, 0.1]], [[-0.7, 0.15], [0.3, 0.15]]]);
  }

  static star(ctx) {
    ctx.beginPath();
    for (let index = 0; index < 10; index++) {
      const angle = (index / 10) * TAU - Math.PI / 2;
      const reach = index % 2 ? 0.45 : 1;
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
    ctx.closePath();
    ctx.fill();
  }
}
