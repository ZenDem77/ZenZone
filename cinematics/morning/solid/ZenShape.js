import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';

const RINGS = [[0.9, -0.2], [0.985, -0.13], [1, 0], [0.985, 0.13], [0.9, 0.2]];

export class ZenShape {
  static build() {
    const ring = ([reach, z]) => Array.from({ length: 8 }, (_, index) => {
      const angle = ((index + 0.5) / 8) * Math.PI * 2;
      return [Math.cos(angle) * reach, Math.sin(angle) * reach, z];
    });
    const rings = RINGS.map(ring);
    const inside = [0, 0, 0];
    const sides = rings.slice(1).flatMap((next, index) => next.flatMap((_, step) => {
      const other = (step + 1) % 8;
      const [a, b, c, d] = [rings[index][step], rings[index][other], next[other], next[step]];
      return [...Shapes.outward(a, b, c, inside), ...Shapes.outward(a, c, d, inside)];
    }));
    const lids = [rings[0], rings.at(-1)].flatMap((edge) => edge.flatMap((point, step) => Shapes.outward([0, 0, edge[0][2]], point, edge[(step + 1) % 8], inside)));
    return [...sides, ...lids];
  }
}
