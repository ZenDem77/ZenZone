import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_STAR } from '../../data/yori/ultimate.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;
const BLADES = 4;

export class StarArt {
  static wisps = null;

  static path(ctx, points, { long = 1, wide = 1, curl = 1 }) {
    const { base, belly } = YORI_STAR.blade;
    const spot = (x, y) => [base + x * (long - base), y * wide * belly + (1 - curl) * 0.24 * x * x];
    ctx.beginPath();
    points.forEach(([x, y, ...rest], index) => {
      if (!index) ctx.moveTo(...spot(x, y));
      else ctx.quadraticCurveTo(...spot(x, y), ...spot(...rest));
    });
  }

  static body(ctx, shape) {
    StarArt.path(ctx, [[-0.08, 0.12], [0.28, 0.46, 0.66, 0.3], [0.92, 0.18, 1, -0.16], [0.8, 0.02, 0.56, 0.02], [0.22, 0.02, -0.02, -0.16]], shape);
    ctx.closePath();
  }

  static face(ctx, shape) {
    StarArt.path(ctx, [[0.02, 0.1], [0.3, 0.36, 0.64, 0.22], [0.87, 0.12, 0.98, -0.12], [0.84, 0.1, 0.62, 0.14], [0.3, 0.2, 0.02, 0.1]], shape);
    ctx.closePath();
  }

  static edge(ctx, shape) {
    StarArt.path(ctx, [[-0.08, 0.12], [0.28, 0.46, 0.66, 0.3], [0.92, 0.18, 1, -0.16], [0.9, 0.13, 0.64, 0.245], [0.29, 0.385, -0.08, 0.12]], shape);
    ctx.closePath();
  }

  static blade(ctx, shape, { edge, heat = 1 }) {
    const { blade: { line }, outlines: { iron, face, shine, channel, channelHot } } = YORI_STAR;
    ctx.lineJoin = 'round';
    StarArt.body(ctx, shape);
    ctx.strokeStyle = YORI_VIEW.ink;
    ctx.lineWidth = line * 2.4;
    ctx.stroke();
    ctx.fillStyle = iron;
    ctx.fill();
    StarArt.face(ctx, shape);
    ctx.fillStyle = face;
    ctx.fill();
    StarArt.path(ctx, [[0.04, -0.1], [0.24, 0.03, 0.56, 0.035], [0.8, 0.03, 0.97, -0.13]], shape);
    ctx.strokeStyle = shine;
    ctx.lineWidth = line * 0.8;
    ctx.stroke();
    if (heat > 0) {
      const { globalAlpha } = ctx;
      StarArt.path(ctx, [[0, 0.02], [0.28, 0.17, 0.3 + 0.28 * heat, 0.13 - 0.02 * heat], [0.5 + 0.3 * heat, 0.1, 0.5 + 0.42 * heat, 0.07 - 0.1 * heat]], shape);
      ctx.lineCap = 'round';
      [[channel, 3.4, 0.9], [channelHot, 1.2, 0.95]].forEach(([color, width, opacity]) => {
        ctx.globalAlpha = globalAlpha * heat * opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = line * width;
        ctx.stroke();
      });
      ctx.globalAlpha = globalAlpha;
    }
    StarArt.edge(ctx, shape);
    ctx.fillStyle = edge;
    ctx.fill();
  }

  static around(ctx, count, draw) {
    for (let index = 0; index < count; index++) {
      ctx.save();
      ctx.rotate((index / BLADES) * TAU);
      draw(index);
      ctx.restore();
    }
  }

  static silhouette(ctx, { x, y, radius, squash = 1, turn, color, opacity, count = BLADES, ...shape }) {
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(radius, radius * squash);
    ctx.rotate(turn);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, YORI_STAR.hub.radius, 0, TAU);
    ctx.fill();
    StarArt.around(ctx, count, () => {
      StarArt.body(ctx, shape);
      ctx.fill();
    });
    ctx.restore();
  }

  static trails(ctx, { long = 1, blur, turn, color }) {
    const { span, parts, steps, opacity, thick } = YORI_STAR.trail;
    const way = Math.sign(blur);
    const reach = span * Math.min(1, Math.abs(blur));
    if (reach < 0.05) return;
    const { globalAlpha } = ctx;
    ctx.fillStyle = color;
    for (let blade = 0; blade < BLADES; blade++) {
      const tip = turn + (blade / BLADES) * TAU - 0.17;
      for (let part = 0; part < parts; part++) {
        const length = reach * ((part + 1) / parts);
        const wide = thick * (1 - (part / parts) * 0.6);
        ctx.globalAlpha = (globalAlpha * opacity) / parts;
        ctx.beginPath();
        ctx.arc(0, 0, long, tip, tip - way * length, way > 0);
        for (let step = steps; step >= 0; step--) {
          const at = tip - way * length * (step / steps);
          const far = long * (1 - wide * (1 - step / steps) ** 1.5);
          ctx.lineTo(Math.cos(at) * far, Math.sin(at) * far);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = globalAlpha;
  }

  static wind(ctx, { long = 1, blur, turn, color }) {
    const { wisps: { count, seed, reach, long: length, width, opacity } } = YORI_STAR;
    const random = new SeededRandom(seed);
    StarArt.wisps ??= Array.from({ length: count }, () => ({ reach: random.range(...reach), angle: random.next() * TAU, long: random.range(...length), width: random.range(...width), pace: random.range(0.35, 0.8) }));
    const { globalAlpha } = ctx;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    StarArt.wisps.slice(0, Math.ceil(count * Smoothness.look.sparks)).forEach((wisp) => {
      const at = wisp.angle + turn * wisp.pace;
      ctx.globalAlpha = globalAlpha * opacity * Math.min(1, Math.abs(blur));
      ctx.lineWidth = wisp.width;
      ctx.beginPath();
      ctx.arc(0, 0, wisp.reach * long, at, at + wisp.long);
      ctx.stroke();
    });
    ctx.globalAlpha = globalAlpha;
  }

  static hub(ctx, { turn, edge, heat }) {
    const { hub: { radius, ring, core, teeth }, blade: { line }, outlines: { iron, face, channel }, light } = YORI_STAR;
    const disc = (size, fill, stroke, width) => {
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, TAU);
      ctx.fillStyle = fill;
      ctx.fill();
      if (!stroke) return;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    disc(radius + line, YORI_VIEW.ink);
    disc(radius, iron, edge, line * 1.3);
    ctx.save();
    ctx.rotate(-turn * 1.7);
    disc(ring, face);
    ctx.fillStyle = iron;
    for (let index = 0; index < teeth; index++) {
      ctx.rotate(TAU / teeth);
      ctx.fillRect(ring * 0.62, -line * 1.4, ring * 0.5, line * 2.8);
    }
    ctx.restore();
    disc(core * 1.3, YORI_VIEW.ink);
    disc(core, heat > 0 ? channel : face);
    if (heat > 0) disc(core * 0.55 * heat, light.core);
  }

  static draw(ctx, { x, y, radius, turn, squash = 1, edge = YORI_VIEW.edge, heat = 1, blur = 0, count = BLADES, thick = 0, opacity = 1, long, wide, curl }) {
    const shape = { long, wide, curl };
    ctx.save();
    ctx.globalAlpha *= opacity;
    if (thick > 0) StarArt.silhouette(ctx, { x, y: y + thick * radius, radius, squash, turn, color: YORI_VIEW.ink, opacity: 1, count, ...shape });
    ctx.translate(x, y);
    ctx.scale(radius, radius * squash);
    StarArt.wind(ctx, { long, blur, turn, color: edge });
    StarArt.trails(ctx, { long, blur, turn, color: edge });
    ctx.save();
    ctx.rotate(turn);
    StarArt.around(ctx, count, () => StarArt.blade(ctx, shape, { edge, heat }));
    ctx.restore();
    StarArt.hub(ctx, { turn, edge, heat });
    ctx.restore();
  }

  static single(ctx, { x, y, size, turn, edge = YORI_VIEW.edge, heat = 1, opacity = 1 }) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(size, size);
    ctx.translate(-0.45, -0.08);
    StarArt.blade(ctx, {}, { edge, heat });
    ctx.restore();
  }
}
