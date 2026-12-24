import { Mesh } from '../../worldEnd/solid/gl/Mesh.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

export class Dust {
  constructor(gl) {
    this.gl = gl;
    this.mesh = new Mesh(gl, [-1, -1, 1, -1, -1, 1, 1, 1], { parts: [2], mode: gl.TRIANGLE_STRIP, places: new Float32Array(12), placeParts: [4, 4, 4] });
    this.list = [];
  }

  begin() {
    this.list.length = 0;
  }

  add(at, size, color, strength, seed, { stretch = 1, turn = 0, heat = 0 } = {}) {
    if (strength > 0.004) this.list.push({ at, size, color, strength, seed, stretch, turn, heat });
  }

  render(canvas, program, eye, settings) {
    const { gl } = this;
    const near = this.list.map((puff) => ({ ...puff, away: Vec.dot(Vec.sub(puff.at, eye.at), eye.forward) })).filter(({ away, size }) => away > -size).sort((a, b) => b.away - a.away);
    if (!near.length) return;
    this.mesh.place(new Float32Array(near.flatMap(({ at, size, color, strength, seed, stretch, turn, heat }) => [...at, size, ...color, strength, seed, stretch, turn, heat])));
    canvas.into(canvas.blended);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    program.use(settings);
    this.mesh.draw();
    gl.disable(gl.BLEND);
  }

  free() {
    this.mesh.free();
  }
}
