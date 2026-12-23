import { CONFIG } from '../data/config.js';
import { GlowDisc } from '../effects/GlowDisc.js';

const TAU = Math.PI * 2;

export class ShapePainter {
  static draw(ctx, parts, unit, time = 0) {
    for (const part of parts ?? []) {
      ShapePainter.drawPart(ctx, part, unit, time, 1);
      if (part.mirror) ShapePainter.drawPart(ctx, part, unit, time, -1);
    }
  }

  static drawPart(ctx, part, unit, time, side) {
    const { outline } = CONFIG.classLook;
    ctx.save();
    ctx.scale(1, side);
    if (part.at) ctx.translate(part.at[0] * unit, part.at[1] * unit);
    if (part.spin) ctx.rotate(time * part.spin);
    if (part.flap) ctx.rotate(Math.sin(time * part.flap.rate * TAU) * part.flap.angle);
    if (part.pulse) ctx.globalAlpha *= 1 - part.pulse.depth * (0.5 + 0.5 * Math.sin(time * part.pulse.rate * TAU));
    if (part.opacity) ctx.globalAlpha *= part.opacity;
    if (part.glow) GlowDisc.render(ctx, (part.x ?? 0) * unit, (part.y ?? 0) * unit, part.glow.radius * unit, part.glow.color, part.glow.opacity);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ShapePainter.trace(ctx, part, unit);
    if (part.fill) {
      ctx.fillStyle = part.fill;
      ctx.fill();
    }
    if (part.stroke !== null && (part.stroke || part.fill)) {
      ctx.strokeStyle = part.stroke ?? outline.color;
      ctx.lineWidth = part.width ?? outline.width;
      ctx.stroke();
    }
    ctx.restore();
  }

  static trace(ctx, part, unit) {
    const { shape, points, x = 0, y = 0, r } = part;
    if (shape === 'circle') ctx.arc(x * unit, y * unit, r * unit, 0, TAU);
    else if (shape === 'arc') ctx.arc(x * unit, y * unit, r * unit, part.start, part.end);
    else if (shape === 'rays') ShapePainter.traceRays(ctx, part, unit);
    else if (shape === 'blob') ShapePainter.traceBlob(ctx, points, unit);
    else if (shape === 'symmetric') ShapePainter.traceBlob(ctx, ShapePainter.reflect(points), unit);
    else ShapePainter.traceLine(ctx, points, unit, shape === 'poly');
  }

  static reflect(points) {
    return [...points, ...points.filter(([, y]) => y !== 0).reverse().map(([x, y]) => [x, -y])];
  }

  static traceLine(ctx, points, unit, closed) {
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x * unit, y * unit) : ctx.lineTo(x * unit, y * unit)));
    if (closed) ctx.closePath();
  }

  static traceBlob(ctx, points, unit) {
    const middle = ([ax, ay], [bx, by]) => [((ax + bx) / 2) * unit, ((ay + by) / 2) * unit];
    ctx.moveTo(...middle(points.at(-1), points[0]));
    points.forEach((point, index) => {
      ctx.quadraticCurveTo(point[0] * unit, point[1] * unit, ...middle(point, points[(index + 1) % points.length]));
    });
    ctx.closePath();
  }

  static traceRays(ctx, { count, from, to, spread }, unit) {
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * TAU;
      const length = Array.isArray(to) ? to[index % to.length] : to;
      ctx.moveTo(Math.cos(angle - spread) * from * unit, Math.sin(angle - spread) * from * unit);
      ctx.lineTo(Math.cos(angle) * length * unit, Math.sin(angle) * length * unit);
      ctx.lineTo(Math.cos(angle + spread) * from * unit, Math.sin(angle + spread) * from * unit);
      ctx.closePath();
    }
  }
}
