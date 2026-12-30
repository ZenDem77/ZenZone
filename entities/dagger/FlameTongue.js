const SMOOTH = 9;

export class FlameTongue {
  static half(share, width) {
    return width * (1 - share) ** 0.75 * (1 + 0.22 * Math.sin(Math.PI * Math.min(1, share * 2)));
  }

  static trace(ctx, { x, y, direction, length, width, bend = 0, phase = 0, rate = 6, sway = 1, steps = SMOOTH }, clock) {
    const left = [];
    const right = [];
    let atX = x;
    let atY = y;
    for (let step = 0; step <= steps; step++) {
      const share = step / steps;
      const angle = direction + bend * share + Math.sin(phase + clock * rate - share * 4.4) * 0.55 * sway * share;
      if (step > 0) {
        atX += (Math.cos(angle) * length) / steps;
        atY += (Math.sin(angle) * length) / steps;
      }
      const half = FlameTongue.half(share, width);
      const nx = -Math.sin(angle) * half;
      const ny = Math.cos(angle) * half;
      left.push([atX + nx, atY + ny]);
      right.push([atX - nx, atY - ny]);
    }
    ctx.moveTo(left[0][0], left[0][1]);
    for (let step = 1; step < steps; step++) FlameTongue.bend(ctx, left[step], left[step + 1]);
    ctx.lineTo(atX, atY);
    for (let step = steps - 1; step > 0; step--) FlameTongue.bend(ctx, right[step], right[step - 1]);
    ctx.closePath();
  }

  static bend(ctx, [x, y], [nextX, nextY]) {
    ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  }
}
