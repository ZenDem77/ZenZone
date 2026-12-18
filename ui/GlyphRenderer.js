export class GlyphRenderer {
  static draw(ctx, glyph, unit, { color, lineWidth }) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const shape of glyph ?? []) {
      ctx.beginPath();
      if (shape.type === 'arc') {
        ctx.arc(shape.cx * unit, shape.cy * unit, shape.r * unit, shape.start, shape.end);
        ctx.stroke();
        continue;
      }
      if (shape.type === 'circle') {
        ctx.arc(shape.cx * unit, shape.cy * unit, shape.r * unit, 0, Math.PI * 2);
        if (shape.fill) ctx.fill();
        else ctx.stroke();
        continue;
      }
      shape.points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x * unit, y * unit) : ctx.lineTo(x * unit, y * unit)));
      if (shape.type === 'fill') {
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
