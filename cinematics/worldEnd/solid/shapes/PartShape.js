import { ShapePainter } from '../../../../render/ShapePainter.js';
import { Frame } from '../gl/Frame.js';
import { Shapes } from './Shapes.js';

const TAU = Math.PI * 2;
const UP = [0, 1, 0];
const RING_STEPS = 26;

export class PartShape {
  static flat([x, y], side = 1) {
    return [y * side, -x];
  }

  static arc({ x = 0, y = 0, r, start = 0, end = TAU }) {
    const steps = Math.ceil(((end - start) / TAU) * RING_STEPS * Math.max(1, r));
    return Array.from({ length: steps + 1 }, (_, index) => {
      const angle = start + ((end - start) * index) / steps;
      return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
    });
  }

  static build(part, { unit, thick, side = 1 }) {
    const { shape, points, x = 0, y = 0, r, width, fill } = part;
    const flat = (list) => list.map((point) => PartShape.flat(point, side));
    const stood = (list) => flat(list).map(([across, back]) => [across, 0, back]);
    if (shape === 'line') return Shapes.rod(stood(points), width / 2 / unit, UP);
    if (shape === 'circle' && fill) return Shapes.moved(Shapes.ball(1), Frame.of({ at: stood([[x, y]])[0], scale: r }));
    if (shape === 'circle' || shape === 'arc') return Shapes.tube(stood(PartShape.arc(part)), width / 2 / unit, 6, UP);
    if (shape === 'rays') return Shapes.star(part).flatMap((ray) => Shapes.card(flat(ray), thick));
    if (shape === 'symmetric') return Shapes.card(Shapes.smoothLoop(flat(ShapePainter.reflect(points))), thick);
    return Shapes.card(shape === 'blob' ? Shapes.smoothLoop(flat(points)) : flat(points), thick);
  }
}
