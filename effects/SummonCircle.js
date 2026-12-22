const TAU = Math.PI * 2;

export class SummonCircle {
  static render(ctx, x, y, { radius, runes, width, flatten }, { progress, spin, color, opacity }) {
    if (progress <= 0 || opacity <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, flatten);
    ctx.rotate(spin);
    ctx.globalAlpha *= opacity;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    for (const share of [1, 0.8]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * share, 0, TAU * progress);
      ctx.stroke();
    }
    for (const turn of [0, Math.PI]) SummonCircle.triangle(ctx, radius * 0.8, turn, progress);
    for (let index = 0; index < runes; index++) {
      const angle = (index / runes) * TAU;
      if (angle > TAU * progress) break;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(radius * 0.9, 0);
      SummonCircle.rune(ctx, index, radius * 0.055);
      ctx.restore();
    }
    ctx.restore();
  }

  static triangle(ctx, radius, turn, progress) {
    const corner = (index) => ({ x: Math.cos(turn + (index / 3) * TAU) * radius, y: Math.sin(turn + (index / 3) * TAU) * radius });
    const reach = progress * 3;
    ctx.beginPath();
    ctx.moveTo(corner(0).x, corner(0).y);
    for (let index = 0; index < reach; index++) {
      const from = corner(index);
      const to = corner(index + 1);
      const share = Math.min(1, reach - index);
      ctx.lineTo(from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share);
    }
    ctx.stroke();
  }

  static rune(ctx, index, size) {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(0, size);
    if (index % 3 === 0) ctx.lineTo(size, 0);
    else if (index % 3 === 1) {
      ctx.moveTo(-size, -size * 0.4);
      ctx.lineTo(size, size * 0.4);
    } else {
      ctx.moveTo(-size * 0.8, 0);
      ctx.lineTo(0, -size);
      ctx.lineTo(size * 0.8, 0);
    }
    ctx.stroke();
  }
}
