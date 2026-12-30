import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Turn } from '../../worldEnd/solid/gl/Turn.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { DaggerHair } from '../../worldEnd/solid/shapes/DaggerHair.js';

const { flames: LOOK } = DAGGER_SOLID;
const TAU = Math.PI * 2;
const STILL = Frame.of();

export class FlameRing {
  constructor(shelf) {
    const random = new SeededRandom(LOOK.seed);
    this.mesh = shelf.mesh(DaggerHair.flame(LOOK.ratio));
    this.spots = Array.from({ length: LOOK.count }, (_, index) => ({ angle: ((index + random.range(0, 0.7)) / LOOK.count) * TAU, high: random.range(...LOOK.high), phase: random.range(0, TAU), rate: random.range(1.5, 2.7) }));
    this.colors = { each: 3, all: new Float32Array(LOOK.colors.flatMap((color) => Tint.linear(color))) };
  }

  piece(time, { middle, radius, size }) {
    if (radius <= 0.6 || size <= 0.02) return null;
    this.mesh.place(new Float32Array(this.spots.flatMap(({ angle, high, phase, rate }) => {
      const out = [Math.cos(angle), 0, Math.sin(angle)];
      const along = [-out[2], 0, out[0]];
      const beat = 0.86 + 0.14 * Math.sin(phase + time * rate * 3);
      return LOOK.group.flatMap(([aside, tall, lean]) => [...Vec.add(Vec.add(middle, out, radius - 0.1), along, aside), high * tall * beat * size, ...Turn.toward(Vec.unit(Vec.add([out[0] * 0.24, 1, out[2] * 0.24], along, lean)))]);
    })));
    return { mesh: this.mesh, frame: STILL, color: [0.02, 0.05, 0.2], flow: [time, LOOK.wave, 0, 0], flame: { kind: 1, colors: this.colors, light: LOOK.light } };
  }
}
