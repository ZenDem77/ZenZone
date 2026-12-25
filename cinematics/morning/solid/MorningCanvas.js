import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { Canvas3D } from '../../worldEnd/solid/gl/Canvas3D.js';

const { units } = SOLID_MORNING;

export class MorningCanvas extends Canvas3D {
  resize(size) {
    super.resize(size);
    const { width, height } = this;
    const half = [Math.ceil(width / 2), Math.ceil(height / 2)];
    this.air = [this.target(...half), this.target(...half)];
    this.blended = this.target(width, height);
    this.focused = this.target(width, height);
    this.deepen();
  }

  deepen() {
    const { gl, held, scene, width, height } = this;
    this.depth = gl.createTexture();
    held.textures.push(this.depth);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, width, height);
    [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([name, value]) => gl.texParameteri(gl.TEXTURE_2D, name, value));
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    this.verify();
  }

  resolve() {
    const { gl, width, height } = this;
    super.resolve();
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    this.show(this.depth, units.depth);
  }

  sweep(program, target, settings) {
    this.into(target);
    program.use(settings);
    this.cover();
  }

  breathe(programs, air, depth) {
    const { gl, scene, blended } = this;
    const [first, second] = this.air;
    if (air) {
      this.sweep(programs.air, first, { ...air, ...depth });
      [[first, second, [1 / first.width, 0]], [second, first, [0, 1 / first.height]]].forEach(([from, to, along]) => {
        this.show(from.texture, units.air);
        this.sweep(programs.soften, to, { ...depth, uAir: { unit: units.air }, uAlong: along });
      });
    } else {
      this.into(first);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    this.show(first.texture, units.air);
    this.show(scene.texture);
    this.sweep(programs.blend, blended, { ...depth, uTexture: { unit: 0 }, uAir: { unit: units.air } });
    return blended;
  }

  sharpen(picture, programs, focus, depth) {
    if (!focus) return picture;
    this.show(picture.texture);
    this.sweep(programs.focus, this.focused, { ...depth, uTexture: { unit: 0 }, uFocus: focus });
    return this.focused;
  }

  finish(programs, { clip, air, focus, grade, puffs }) {
    const { chain } = this;
    const depth = { uDepth: { unit: units.depth }, uClip: clip };
    this.resolve();
    const blended = this.breathe(programs, air, depth);
    puffs(depth);
    const picture = this.sharpen(blended, programs, focus, depth);
    this.bloom(picture, programs);
    this.show(picture.texture);
    this.show(chain[0].texture, 1);
    this.sweep(programs.grade, null, { ...depth, ...grade, uTexture: { unit: 0 }, uGlow: { unit: 1 } });
  }
}
