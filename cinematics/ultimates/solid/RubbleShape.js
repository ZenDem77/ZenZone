import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';

const HALF = 0.68;
const CORNERS = [[-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]];
const FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];

export class RubbleShape {
  static build(random) {
    const corners = CORNERS.map((corner) => corner.map((side) => side * HALF * random.range(0.6, 1.2)));
    const chips = new Map();
    const chip = (from, to) => {
      const key = `${from},${to}`;
      if (!chips.has(key)) chips.set(key, Vec.mix(corners[from], corners[to], random.range(0.1, 0.32)));
      return chips.get(key);
    };
    const flat = (ring) => ring.slice(2).flatMap((point, index) => Shapes.outward(ring[0], ring[index + 1], point, [0, 0, 0]));
    const sides = FACES.flatMap((face) => flat(face.flatMap((corner, index) => [chip(corner, face.at(index - 1)), chip(corner, face[(index + 1) % 4])])));
    const tips = CORNERS.flatMap((_, corner) => {
      const near = [...new Set(FACES.filter((face) => face.includes(corner)).flatMap((face) => [face.at(face.indexOf(corner) - 1), face[(face.indexOf(corner) + 1) % 4]]))];
      return flat(near.map((other) => chip(corner, other)));
    });
    return [...sides, ...tips];
  }
}
