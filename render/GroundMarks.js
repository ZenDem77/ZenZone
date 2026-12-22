export class GroundMarks {
  constructor(map, biome, random) {
    const { marks } = biome.settings;
    this.kind = marks.kind;
    this.palette = biome.look.palette;
    this.reach = marks.maxSize;
    this.marks = Array.from({ length: Math.round((map.width * map.height) / marks.area) }, () => ({
      x: random.range(0, map.width),
      y: random.range(0, map.height),
      size: random.range(marks.minSize, marks.maxSize),
      bend: random.range(0.08, 0.2),
      lines: random.int(2, 4),
    })).filter((mark) => biome.depth(mark) > -marks.maxSize * 2);
  }

  paint(ctx, { left, top, right, bottom }) {
    const { reach } = this;
    ctx.save();
    ctx.lineCap = 'round';
    for (const mark of this.marks) {
      if (mark.x + reach < left || mark.x - reach > right || mark.y + reach < top || mark.y - reach > bottom) continue;
      if (this.kind === 'dune') this.paintDune(ctx, mark);
      else this.paintDrift(ctx, mark);
    }
    ctx.restore();
  }

  paintDune(ctx, { x, y, size, bend, lines }) {
    const { grassLight, grassDark } = this.palette;
    for (let index = 0; index < lines; index++) {
      const half = (size / 2) * (1 - index * 0.16);
      const lineY = y + index * 13;
      for (const [color, shift, opacity] of [[grassDark, 3, 0.5], [grassLight, 0, 0.75]]) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = opacity;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - half + index * 9, lineY + shift);
        ctx.quadraticCurveTo(x + index * 9, lineY + shift - size * bend, x + half + index * 9, lineY + shift);
        ctx.stroke();
      }
    }
  }

  paintDrift(ctx, { x, y, size, bend }) {
    const { grassLight, grassDark, stoneTop } = this.palette;
    for (const [color, shift, scale, opacity] of [[grassDark, 7, 1, 0.45], [grassLight, 0, 1, 0.8], [stoneTop, -4, 0.62, 0.55]]) {
      ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.ellipse(x - (1 - scale) * size * 0.2, y + shift, (size / 2) * scale, size * (0.1 + bend * 0.5) * scale, -0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
