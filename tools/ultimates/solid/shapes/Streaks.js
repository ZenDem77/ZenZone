import { Mesh } from '../gl/Mesh.js';

const STRIP = [0, -1, 0, 1, 1, -1, 1, 1];

export class Streaks {
  constructor(gl) {
    this.mesh = new Mesh(gl, STRIP, { parts: [2], mode: gl.TRIANGLE_STRIP, places: new Float32Array(12), placeParts: [4, 4, 4] });
    this.data = [];
  }

  begin() {
    this.data.length = 0;
  }

  add(from, to, width, color, soft = 1, thin = width) {
    this.data.push(from[0], from[1], from[2], width, to[0], to[1], to[2], thin, color[0], color[1], color[2], soft);
  }

  path(points, width, color, soft = 1) {
    for (let index = 1; index < points.length; index++) this.add(points[index - 1], points[index], width, color, soft);
  }

  render(canvas, program, eye) {
    if (!this.data.length) return;
    this.mesh.place(new Float32Array(this.data));
    program.use(eye.uniforms);
    canvas.glowing(() => this.mesh.draw());
  }
}
