import { BOULDERS } from '../../../../data/worldEnd/boulders.js';
import { SeededRandom } from '../../../../render/SeededRandom.js';
import { Frame } from '../gl/Frame.js';
import { Mesh } from '../gl/Mesh.js';
import { BoulderShape } from './BoulderShape.js';

const STILL = Frame.of();
const SIZE = 8;

export class Boulders {
  constructor(gl, seed) {
    this.kinds = BOULDERS.kinds.map(({ level, from }) => ({ from, mesh: new Mesh(gl, BoulderShape.build(new SeededRandom(seed), level)), data: [] }));
    this.data = [];
  }

  begin() {
    this.data.length = 0;
  }

  add([x, y, z], size, axis, angle) {
    this.data.push(x, y, z, size, ...axis, angle);
  }

  sort({ uEye: [ex, ey, ez], uForward: [fx, fy, fz], uPixel }) {
    const { data, kinds } = this;
    kinds.forEach((kind) => { kind.data.length = 0; });
    for (let index = 0; index < data.length; index += SIZE) {
      const [x, y, z, size] = [data[index] - ex, data[index + 1] - ey, data[index + 2] - ez, data[index + 3]];
      if (x * fx + y * fy + z * fz < -size * 1.2) continue;
      const pixels = size / (Math.max(0.01, Math.hypot(x, y, z)) * uPixel);
      if (pixels < BOULDERS.least) continue;
      const { data: list } = kinds.find(({ from }) => pixels >= from);
      for (let step = 0; step < SIZE; step++) list.push(data[index + step]);
    }
    return kinds.filter((kind) => kind.data.length > 0);
  }

  render(program, settings) {
    if (this.data.length === 0) return;
    const seen = this.sort(settings);
    program.use({ ...settings, uModel: STILL, uGrow: 0 });
    seen.forEach(({ mesh, data }) => {
      mesh.place(new Float32Array(data));
      mesh.draw();
    });
  }

  cast(program, uMatrix) {
    if (this.data.length === 0) return;
    const { mesh } = this.kinds[BOULDERS.shadow];
    program.use({ uMatrix, uGrow: 0, uModel: STILL });
    mesh.place(new Float32Array(this.data));
    mesh.draw();
  }
}
