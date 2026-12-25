const TAU = Math.PI * 2;
const WOLF = [
  [1.12, -0.3], [0.86, -0.46], [0.74, -0.78], [0.6, -0.52], [0.42, -0.62], [0.4, -0.44], [0.02, -0.4], [-0.44, -0.34], [-0.72, -0.34], [-1.12, -0.62], [-1.5, -0.6], [-1.16, -0.4], [-0.84, -0.16],
  [-0.94, 0.08], [-1.24, 0.18], [-1.5, 0.46], [-1.36, 0.48], [-1.12, 0.32], [-0.78, 0.26], [-0.9, 0.5], [-1.12, 0.74], [-0.94, 0.74], [-0.68, 0.46], [-0.46, 0.14], [-0.06, 0.12], [0.3, 0.16],
  [0.56, 0.34], [0.9, 0.62], [1.06, 0.58], [0.78, 0.26], [0.92, 0.22], [1.26, 0.4], [1.38, 0.32], [0.98, 0.04], [0.68, -0.04], [0.74, -0.14], [1.06, -0.14],
];
const TOES = [[-0.68, -0.28, 0.2, -0.45], [-0.26, -0.66, 0.23, -0.14], [0.26, -0.66, 0.23, 0.14], [0.68, -0.28, 0.2, 0.45]];

export class BeastMarks {
  static wolf(ctx, size) {
    WOLF.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x * size, y * size) : ctx.lineTo(x * size, y * size)));
    ctx.closePath();
  }

  static paw(ctx, size) {
    ctx.moveTo(0, -size * 0.18);
    ctx.bezierCurveTo(size * 0.36, -size * 0.2, size * 0.44, size * 0.14, size * 0.62, size * 0.34);
    ctx.bezierCurveTo(size * 0.82, size * 0.66, size * 0.44, size * 0.9, 0, size * 0.72);
    ctx.bezierCurveTo(-size * 0.44, size * 0.9, -size * 0.82, size * 0.66, -size * 0.62, size * 0.34);
    ctx.bezierCurveTo(-size * 0.44, size * 0.14, -size * 0.36, -size * 0.2, 0, -size * 0.18);
    ctx.closePath();
    TOES.forEach(([x, y, r, lean]) => {
      ctx.moveTo((x + Math.cos(lean) * r) * size, (y + Math.sin(lean) * r) * size);
      ctx.ellipse(x * size, y * size, r * size, r * 1.32 * size, lean, 0, TAU);
      ctx.closePath();
      const tip = [x * 1.24 + lean * 0.12, y * 1.1 - 0.5];
      ctx.moveTo((x - 0.1) * size, (y - r * 1.1) * size);
      ctx.lineTo(tip[0] * size, tip[1] * size);
      ctx.lineTo((x + 0.1) * size, (y - r * 1.1) * size);
      ctx.closePath();
    });
  }

  static heart(ctx, size) {
    ctx.moveTo(0, size * 0.92);
    ctx.bezierCurveTo(-size * 0.5, size * 0.5, -size * 1.08, size * 0.12, -size, -size * 0.4);
    ctx.bezierCurveTo(-size * 0.9, -size * 0.92, -size * 0.2, -size * 0.96, 0, -size * 0.4);
    ctx.bezierCurveTo(size * 0.2, -size * 0.96, size * 0.9, -size * 0.92, size, -size * 0.4);
    ctx.bezierCurveTo(size * 1.08, size * 0.12, size * 0.5, size * 0.5, 0, size * 0.92);
    ctx.closePath();
  }

  static cutHeart(ctx, size) {
    BeastMarks.heart(ctx, size);
    [-0.42, 0, 0.42].forEach((side) => {
      const from = [(side + 0.62) * size, -1.42 * size];
      const to = [(side - 0.62) * size, 1.3 * size];
      ctx.moveTo(...from);
      ctx.quadraticCurveTo((side + 0.09) * size, -0.02 * size, ...to);
      ctx.quadraticCurveTo((side - 0.09) * size, -0.1 * size, ...from);
      ctx.closePath();
    });
  }
}
