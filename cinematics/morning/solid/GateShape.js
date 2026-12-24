import { MORNING } from '../../../data/morning/script.js';
import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';
import { Clay, TRAIT } from './Clay.js';

const COUNT = 17;

export class GateShape {
  static build() {
    const { center: [x, y], reach: [wide, tall] } = MORNING.door;
    const random = new SeededRandom(SOLID_MORNING.scenery.seed + 3);
    const stone = Clay.color('stone');
    const light = Tint.scale(SOLID_MORNING.door.light, SOLID_MORNING.door.runes);
    const blocks = Array.from({ length: COUNT }, (_, index) => {
      const angle = -0.66 + (index / (COUNT - 1)) * (Math.PI + 1.32);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const key = index === (COUNT - 1) / 2;
      const size = (key ? 0.86 : random.range(0.62, 0.78));
      const lean = random.range(-0.07, 0.07);
      const frame = (lift) => Frame.of({ at: [x + cos * (wide + 0.72 + lift), y + sin * (tall + 0.72 + lift), 0.28], x: [-sin, cos, lean], y: [cos, sin, 0], z: [lean * sin, -lean * cos, 1] });
      const shape = Clay.boulder(3, random, { square: 7, rough: 0.045 });
      const block = Shapes.moved(Shapes.moved(shape, Frame.of({ x: [size * random.range(0.8, 0.88), 0, 0], y: [0, size, 0], z: [0, 0, size * random.range(0.74, 0.92)] })), frame(random.range(-0.06, 0.08)));
      return [...Clay.paint(block, stone.map((part) => part * random.range(0.72, 1.18)), TRAIT.stone), ...Clay.paint(Shapes.moved(GateShape.rune(random, size), frame(0)), light, TRAIT.light)];
    });
    const feet = [-1, 1].map((side) => {
      const slab = Shapes.moved(Clay.boulder(3, random, { square: 8, rough: 0.04 }), Frame.of({ at: [x + side * (wide + 0.5), -0.1, 0.28], x: [1.35, 0, 0], y: [0, 0.42, 0], z: [0, 0, 1.1] }));
      return Clay.paint(slab, stone, TRAIT.stone);
    });
    return [...blocks, ...feet].flat();
  }

  static rune(random, size) {
    const depth = -size * 0.86;
    const spots = [[-0.16, -0.34], [0.16, -0.3], [0, 0], [-0.17, 0.32], [0.17, 0.34], [0, -0.38], [0, 0.4]].map(([x, y]) => [x * size, y * size, depth]);
    const first = random.int(0, 1);
    const strokes = [[5, 2], [2, 3 + first], [first, 2], ...(random.next() > 0.5 ? [[3, 6], [6, 4]] : [[2, 6]])];
    return strokes.flatMap(([from, to]) => Shapes.rod([spots[from], spots[to]], 0.026, [0, 0, 1]));
  }
}
