import { BEAST_MODEL } from '../../../../data/ultimates/beastModel.js';
import { SeededRandom } from '../../../../render/SeededRandom.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Shapes } from '../../../worldEnd/solid/shapes/Shapes.js';

const TAU = Math.PI * 2;
const SMOOTH = 4;

export class BeastShape {
  static build(kind) {
    const { limbs, parts } = BEAST_MODEL[kind];
    return { limbs, parts: parts.map(({ shapes, ...part }) => ({ ...part, data: shapes.flatMap((shape) => BeastShape[shape.shape](shape)) })) };
  }

  static bend({ path, sides = 12, up = [1, 0, 0], squash = [1, 1, 1], mirror = false }) {
    const points = Shapes.bend(path.map(([x, y, z]) => [x, y, z]), SMOOTH);
    const radii = Shapes.bend(path.map(([, , , radius]) => [radius]), SMOOTH).map(([radius]) => Math.max(0.001, radius));
    const data = BeastShape.squeezed(Shapes.tube(points, radii, sides, up), squash);
    return mirror ? [...data, ...BeastShape.flipped(data)] : data;
  }

  static ball({ at, size, level = 3, mirror = false }) {
    const [x, y, z] = [size].flat().length === 3 ? size : [size, size, size];
    const data = Shapes.moved(Shapes.ball(level), Frame.of({ at, x: [x, 0, 0], y: [0, y, 0], z: [0, 0, z] }));
    return mirror ? [...data, ...BeastShape.flipped(data)] : data;
  }

  static spikes({ heart, along, radii, tip, count, size, start = 0, span = TAU, shift = 0 }) {
    const forward = Vec.unit(along);
    const side = Vec.unit(Vec.cross(forward, [0, 1, 0.001]));
    const top = Vec.cross(side, forward);
    return Array.from({ length: count }, (_, index) => {
      const angle = start + shift + (index / count) * span;
      const way = Vec.add(Vec.scale(side, Math.cos(angle) * radii[0]), top, Math.sin(angle) * radii[1]);
      const root = Vec.add(heart, way);
      const long = tip[0] * (index % 2 ? 0.78 : 1);
      const end = Vec.add(Vec.add(root, Vec.unit(way), long), forward, -tip[1]);
      return BeastShape.thorn(root, end, size);
    }).flat();
  }

  static thorns({ list, size, mirror = false }) {
    const data = list.flatMap(([from, to]) => BeastShape.thorn(from, to, size));
    return mirror ? [...data, ...BeastShape.flipped(data)] : data;
  }

  static thorn(root, end, size) {
    const away = Vec.unit(Vec.sub(end, root));
    const up = Math.abs(away[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    return Shapes.tube([Vec.add(root, away, -size), root, end], [size * 0.6, size, 0.001], 5, up);
  }

  static rocks({ list, seed }) {
    const random = new SeededRandom(seed);
    return list.flatMap(([x, y, z, size]) => Shapes.moved(Shapes.ball(1, 0.16, random), Frame.of({ at: [x, y, z], scale: size })));
  }

  static heart({ at, size, thick, pitch }) {
    const points = [[0, 1], [-0.92, 0.12], [-0.84, -0.7], [-0.3, -0.78], [0, -0.36], [0.3, -0.78], [0.84, -0.7], [0.92, 0.12]].map(([x, z]) => [x * size, z * size]);
    return Shapes.moved(Shapes.card(Shapes.smoothLoop(points), thick), Frame.turned({ at, pitch }));
  }

  static squeezed(data, [x, y, z]) {
    if (x === 1 && y === 1 && z === 1) return data;
    return data.map((value, index) => value * (index % 6 < 3 ? [x, y, z][index % 3] : 1));
  }

  static flipped(data) {
    const turned = [];
    for (let index = 0; index < data.length; index += 18) {
      [0, 12, 6].forEach((corner) => turned.push(...data.slice(index + corner, index + corner + 6).map((value, axis) => (axis % 3 === 0 ? -value : value))));
    }
    return turned;
  }
}
