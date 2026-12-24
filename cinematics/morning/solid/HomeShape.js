import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';
import { Clay, TRAIT } from './Clay.js';

export class HomeShape {
  static build(roof) {
    const box = (shape, color, trait) => Clay.paint(Shapes.box(shape), color, trait);
    const [wall, beam, base, door] = ['wall', 'beam', 'base', 'door'].map(Clay.color);
    const posts = [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]].flatMap(([x, z]) => HomeShape.block([x - 0.05, 0.1, z - 0.05], [x + 0.05, 0.82, z + 0.05], beam, TRAIT.wood));
    return [
      ...box({ y0: -0.8, y1: 0.14, w0: 0.68, d0: 0.58 }, base, TRAIT.stone),
      ...box({ y0: 0.1, y1: 0.82, w0: 0.6, d0: 0.5 }, wall),
      ...posts,
      ...[-0.52, 0.52].flatMap((z) => HomeShape.block([-0.62, 0.76, z - 0.03], [0.62, 0.84, z + 0.03], beam, TRAIT.wood)),
      ...HomeShape.gable(wall),
      ...HomeShape.roof(Clay.color(roof)),
      ...HomeShape.block([0.24, 1, -0.32], [0.42, 1.72, -0.14], base, TRAIT.stone),
      ...[1, -1].flatMap((side) => [
        ...HomeShape.block([-0.12, 0.1, side * 0.5 - 0.03], [0.12, 0.56, side * 0.5 + 0.03], door, TRAIT.wood),
        ...[-0.38, 0.38].flatMap((x) => HomeShape.window(x, side)),
      ]),
    ];
  }

  static block([x0, y0, z0], [x1, y1, z1], color, trait) {
    const shape = Shapes.box({ x: 0, y0, y1, w0: (x1 - x0) / 2, d0: (z1 - z0) / 2 });
    for (let index = 0; index < shape.length; index += 6) {
      shape[index] += (x0 + x1) / 2;
      shape[index + 2] += (z0 + z1) / 2;
    }
    return Clay.paint(shape, color, trait);
  }

  static window(x, side) {
    const z = side * 0.5;
    return [
      ...HomeShape.block([x - 0.13, 0.32, z - 0.025], [x + 0.13, 0.62, z + 0.025], Clay.color('beam'), TRAIT.wood),
      ...HomeShape.block([x - 0.095, 0.355, z - 0.035], [x + 0.095, 0.585, z + 0.035], SOLID_MORNING.windows.color, TRAIT.light),
    ];
  }

  static gable(color) {
    return Clay.paint([0.5, -0.5].flatMap((z) => Shapes.outward([-0.6, 0.82, z], [0.6, 0.82, z], [0, 1.4, z], [0, 1, 0])), color);
  }

  static roof(color) {
    const slab = [1, -1].flatMap((side) => {
      const at = (across, z, lift) => [side * across, 1.48 - across * 0.92 + lift, z];
      const corners = (lift) => [at(0, -0.66, lift), at(0, 0.66, lift), at(0.82, 0.66, lift), at(0.82, -0.66, lift)];
      const [high, low] = [corners(0.05), corners(-0.03)];
      const inside = [side * 0.4, 1.1, 0];
      const face = ([a, b, c, d]) => [...Shapes.outward(a, b, c, inside), ...Shapes.outward(a, c, d, inside)];
      return [...face(high), ...face([high[2], high[3], low[3], low[2]]), ...face([high[1], high[2], low[2], low[1]]), ...face([high[3], high[0], low[0], low[3]])];
    });
    return Clay.paint(slab, color);
  }
}
