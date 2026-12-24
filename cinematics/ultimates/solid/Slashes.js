import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Mesh } from '../../worldEnd/solid/gl/Mesh.js';

export class Slashes {
  constructor(gl) {
    const { steps } = SOLID_ULTIMATE.slash;
    this.gl = gl;
    this.mesh = new Mesh(gl, Array.from({ length: steps + 1 }, (_, step) => [step / steps, -1, step / steps, 1]).flat(), { parts: [2], mode: gl.TRIANGLE_STRIP, places: null });
  }

  render(program, settings, slashes) {
    if (!slashes.length) return;
    const { gl } = this;
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    program.use(settings);
    slashes.forEach(({ heart, across, along, from, to, wide, age = 0, seed = 0, power = 1, cover = 0.7, lean = 1.6 }) => {
      program.set({ uHeart: heart, uAcross: across, uAlong: along, uArc: [from, to, wide, lean], uCut: [age, seed, power, cover] });
      this.mesh.draw();
    });
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  free() {
    this.mesh.free();
  }
}
