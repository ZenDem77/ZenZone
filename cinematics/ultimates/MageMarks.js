const TAU = Math.PI * 2;

export class MageMarks {
  static star(ctx, size) {
    const head = { x: size * 0.26, y: size * 0.3 };
    ctx.moveTo(head.x + size * 0.44, head.y);
    for (let index = 1; index <= 10; index++) {
      const angle = (index / 10) * TAU;
      const far = size * (index % 2 ? 0.2 : 0.44);
      ctx.lineTo(head.x + Math.cos(angle) * far, head.y + Math.sin(angle) * far);
    }
    ctx.closePath();
    [[-0.98, -0.62, 0.07], [-0.66, -0.96, 0.085], [-0.98, -1.02, 0.12]].forEach(([x, y, half]) => {
      const dx = head.x - x * size;
      const dy = head.y - y * size;
      const length = Math.hypot(dx, dy);
      const root = { x: head.x - (dx / length) * size * 0.42 + (dy / length) * (y - x) * size * 0.14, y: head.y - (dy / length) * size * 0.42 - (dx / length) * (y - x) * size * 0.14 };
      ctx.moveTo(x * size, y * size);
      ctx.lineTo(root.x - (dy / length) * half * size, root.y + (dx / length) * half * size);
      ctx.lineTo(root.x + (dy / length) * half * size, root.y - (dx / length) * half * size);
      ctx.closePath();
    });
  }

  static bar(ctx, from, to, half) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const px = (-dy / length) * half;
    const py = (dx / length) * half;
    ctx.moveTo(from.x + px, from.y + py);
    ctx.lineTo(to.x + px * 0.4, to.y + py * 0.4);
    ctx.lineTo(to.x - px * 0.4, to.y - py * 0.4);
    ctx.lineTo(from.x - px, from.y - py);
    ctx.closePath();
  }

  static crystal(ctx, size) {
    for (let arm = 0; arm < 6; arm++) {
      const angle = (arm / 6) * TAU + TAU / 12;
      const at = (far, turn = 0, base = 0) => ({ x: Math.cos(angle) * base * size + Math.cos(angle + turn) * far * size, y: Math.sin(angle) * base * size + Math.sin(angle + turn) * far * size });
      MageMarks.bar(ctx, at(0.02), at(1), size * 0.062);
      for (const [base, reach] of [[0.42, 0.34], [0.68, 0.24]]) {
        for (const side of [-1.05, 1.05]) MageMarks.bar(ctx, at(0, 0, base), at(reach, side, base), size * 0.05);
      }
    }
  }
}
