const THIN = 0.14;

export class Petal {
  static trace(ctx, size) {
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.bezierCurveTo(-size * 0.7, -size * 0.62, size * 0.28, -size * 0.98, size, -size * 0.3);
    ctx.quadraticCurveTo(size * 0.86, -size * 0.1, size * 0.66, 0);
    ctx.quadraticCurveTo(size * 0.86, size * 0.1, size, size * 0.3);
    ctx.bezierCurveTo(size * 0.28, size * 0.98, -size * 0.7, size * 0.62, -size, 0);
    ctx.closePath();
  }

  static render(ctx, { x, y, size, angle, flip = 1, color, back, vein, line, opacity = 1 }) {
    const tilt = Math.sign(flip || 1) * Math.max(THIN, Math.abs(flip));
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(1, tilt);
    Petal.trace(ctx, size);
    ctx.strokeStyle = line;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = flip < 0 ? back : color;
    ctx.fill();
    ctx.strokeStyle = vein;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-size * 0.82, 0);
    ctx.lineTo(size * 0.3, 0);
    ctx.stroke();
    ctx.restore();
  }
}
