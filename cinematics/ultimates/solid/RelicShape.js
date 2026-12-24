import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';

const BLADE = [[0, 0.034], [0.05, 0.046], [0.16, 0.032], [0.62, 0.036], [0.84, 0.05], [1, 0]];
const WING = [[0, 0.02], [0.05, -0.028], [0.16, -0.02], [0.27, 0.052], [0.17, 0.028], [0.07, 0.034]];

export class RelicShape {
  static build() {
    const upright = [
      ...Shapes.blade(BLADE.map(([along, half]) => [along, half, half]), 0, 0.74, 0.013),
      ...Shapes.box({ y0: -0.032, y1: 0.004, w0: 0.036, w1: 0.05, d0: 0.026 }),
      ...Shapes.box({ y0: -0.19, y1: -0.032, w0: 0.0115, d0: 0.0115 }),
      ...Shapes.moved(Shapes.ball(1), Frame.of({ at: [0, -0.212, 0], scale: 0.026 })),
      ...[1, -1].flatMap((side) => Shapes.moved(Shapes.card(WING.map(([x, z]) => [x * side, z]), 0.012), Frame.of({ at: [0, -0.012, 0], x: [1, 0, 0], y: [0, 0, 1], z: [0, 1, 0] }))),
    ];
    return Shapes.moved(upright, Frame.of({ at: [0, 0.74, 0], x: [1, 0, 0], y: [0, -1, 0], z: [0, 0, -1] }));
  }
}
