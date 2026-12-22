const TAU = Math.PI * 2;
const OUTLINE = '#4a3a3c';

export class DecorPainter {
  static paint(ctx, kind, x, y, palette) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    DecorPainter[kind](ctx, palette);
    ctx.restore();
  }

  static shape(ctx, color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  static box(ctx, color, x, y, width, height, corner = 3) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, corner);
    ctx.fill();
    ctx.stroke();
  }

  static bedroll(ctx) {
    DecorPainter.box(ctx, '#7a6f94', -34, -26, 68, 52, 12);
    DecorPainter.box(ctx, '#968bb0', -34, 4, 68, 22, 10);
    DecorPainter.box(ctx, '#cfc7dc', -22, -34, 44, 16, 8);
  }

  static log(ctx, palette) {
    DecorPainter.box(ctx, palette.trunk, -38, -9, 76, 20, 10);
    ctx.fillStyle = '#c0a688';
    ctx.beginPath();
    ctx.ellipse(33, 1, 7, 10, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.lineTo(14, -2);
    ctx.moveTo(-14, 5);
    ctx.lineTo(20, 5);
    ctx.stroke();
  }

  static crate(ctx) {
    DecorPainter.box(ctx, '#8d7560', -15, -15, 30, 30);
    ctx.beginPath();
    ctx.moveTo(-11, -11);
    ctx.lineTo(11, 11);
    ctx.moveTo(11, -11);
    ctx.lineTo(-11, 11);
    ctx.stroke();
  }

  static pot(ctx) {
    ctx.strokeStyle = '#5a4a40';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-36, 22);
    ctx.lineTo(-20, -34);
    ctx.moveTo(36, 22);
    ctx.lineTo(20, -34);
    ctx.stroke();
  }

  static dummy(ctx) {
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#6d5545';
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(0, -20);
    ctx.moveTo(-22, -8);
    ctx.lineTo(22, -8);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    DecorPainter.box(ctx, '#b7a27c', -12, -18, 24, 28, 8);
    ctx.fillStyle = '#cbb890';
    ctx.beginPath();
    ctx.arc(0, -28, 11, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  static rack(ctx) {
    DecorPainter.box(ctx, '#7b6251', -40, 0, 80, 8);
    [-26, 0, 26].forEach((x) => {
      DecorPainter.box(ctx, '#a9adbd', x - 3, -34, 6, 36, 2);
      DecorPainter.box(ctx, '#6a5a8c', x - 9, -4, 18, 5, 2);
    });
  }

  static ring(ctx, palette) {
    ctx.strokeStyle = palette.tile;
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 12]);
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, 98, 74, 0, 0, TAU);
    ctx.stroke();
  }

  static banner(ctx) {
    DecorPainter.box(ctx, '#6d5545', -3, -60, 6, 74, 2);
    DecorPainter.shape(ctx, '#66549a', [[3, -58], [42, -52], [32, -38], [42, -24], [3, -26]]);
    ctx.fillStyle = '#cbbcf2';
    ctx.beginPath();
    ctx.arc(18, -41, 5, 0, TAU);
    ctx.fill();
  }
}
