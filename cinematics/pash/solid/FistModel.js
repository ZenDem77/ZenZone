import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { PashModel } from './PashModel.js';

export class FistModel {
  constructor(shelf) {
    this.meshes = Object.fromEntries(['storm', 'lifting'].map((name) => [name, shelf.mesh(PashModel.sculpt(name), { places: null })]));
  }

  static frame({ at, aim, up = [0, 1, 0], size, long = 1 }) {
    const z = Vec.scale(Vec.unit(aim), -1);
    const x = Vec.unit(Vec.cross(Math.abs(Vec.dot(up, z)) > 0.97 ? [1, 0, 0] : up, z));
    return Frame.of({ at, x: Vec.scale(x, size), y: Vec.scale(Vec.cross(z, x), size), z: Vec.scale(z, size * long) });
  }

  render(gl, program, settings, winds) {
    if (!winds.length) return;
    program.use({ ...settings, uGrow: 0, uSway: [0, 0, 0, 0] });
    gl.disable(gl.CULL_FACE);
    winds.forEach(({ kind, opacity, speed = 1, worn = 0, bright = 1, ...pose }) => {
      const mesh = this.meshes[kind];
      program.set({ uModel: FistModel.frame(pose), uWind: [opacity, speed, worn, bright] });
      gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false);
      mesh.draw();
      gl.colorMask(true, true, true, false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      mesh.draw();
      gl.disable(gl.BLEND);
    });
    gl.colorMask(true, true, true, true);
  }
}
