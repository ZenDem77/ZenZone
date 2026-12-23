import { SeededRandom } from '../../../../render/SeededRandom.js';
import { Mesh } from '../gl/Mesh.js';
import { Shapes } from './Shapes.js';

export class Rocks {
  constructor(gl, seed) {
    this.mesh = new Mesh(gl, Shapes.ball(1, 0.2, new SeededRandom(seed)));
    this.data = [];
  }

  begin() {
    this.data.length = 0;
  }

  add(at, size, axis, angle) {
    this.data.push(at[0], at[1], at[2], size, axis[0], axis[1], axis[2], angle);
  }

  render(program, settings) {
    if (!this.data.length) return;
    this.mesh.place(new Float32Array(this.data));
    program.use(settings);
    this.mesh.draw();
  }
}
