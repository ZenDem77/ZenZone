import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const { bolt: BOLT } = DAGGER_SOLID;
const STRIP = [0, -1, 0, 1, 1, -1, 1, 1];

export class BoltShape {
  constructor(shelf, gl) {
    this.mesh = shelf.mesh(STRIP, { parts: [2], mode: gl.TRIANGLE_STRIP, places: new Float32Array(12), placeParts: [4, 4, 4] });
    this.data = [];
  }

  static path(from, to, { seed, jag = BOLT.jag, steps = BOLT.steps }) {
    const random = new SeededRandom(seed);
    const along = Vec.unit(Vec.sub(to, from));
    const side = Vec.unit(Vec.cross(along, Math.abs(along[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]));
    const other = Vec.cross(along, side);
    let points = [from, to];
    let reach = Vec.length(Vec.sub(to, from)) * jag;
    for (let step = 0; step < steps; step++) {
      points = points.flatMap((point, index) => {
        if (index === 0) return [point];
        const middle = Vec.mix(points[index - 1], point, random.range(0.38, 0.62));
        return [Vec.add(Vec.add(middle, side, random.range(-reach, reach)), other, random.range(-reach, reach)), point];
      });
      reach *= 0.5;
    }
    return points;
  }

  static branches(points, { seed, count, long, fall = -0.4 }) {
    const random = new SeededRandom(seed);
    return Array.from({ length: count }, (_, index) => {
      const place = Math.floor(points.length * (0.14 + (0.74 * (index + random.next())) / count));
      const [from, next] = [points[place], points[Math.min(points.length - 1, place + 1)]];
      const angle = random.range(0, Math.PI * 2);
      const way = Vec.unit(Vec.add(Vec.unit(Vec.sub(next, from)), [Math.cos(angle), fall, Math.sin(angle)], 1.5));
      return BoltShape.path(from, Vec.add(from, way, random.range(...long)), { seed: seed * 7 + index, steps: 4, jag: 0.2 });
    });
  }

  begin() {
    this.data.length = 0;
  }

  add(points, width, { power = 1, dark = 0, thin = 0.3 } = {}) {
    if (power <= 0.01) return;
    const last = points.length - 1;
    const wide = (index) => width * (1 - (1 - thin) * (index / last));
    for (let index = 1; index <= last; index++) this.data.push(...points[index - 1], wide(index - 1), ...points[index], wide(index), power, dark, 0, 0);
  }

  render(gl, program, settings) {
    if (!this.data.length) return;
    this.mesh.place(new Float32Array(this.data));
    program.use({ ...settings, uWhite: BOLT.white, uIce: BOLT.edge, uCore: BOLT.core });
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    [[gl.FUNC_ADD, gl.ONE], [gl.MAX, gl.ONE], [gl.FUNC_ADD, gl.ONE_MINUS_SRC_ALPHA]].forEach(([kind, behind], pass) => {
      gl.blendEquation(kind);
      gl.blendFunc(gl.ONE, behind);
      program.set({ uPass: pass });
      this.mesh.draw();
    });
    gl.blendEquation(gl.FUNC_ADD);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
}
