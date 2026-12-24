import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { Eye } from '../../worldEnd/solid/gl/Eye.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const { units, shade } = SOLID_MORNING;
const LAYERS = ['near', 'far', 'lamp'];

export class ShadowMap {
  constructor(gl) {
    this.gl = gl;
    this.size = 0;
    this.samplers = [gl.LEQUAL, null].map((compare) => {
      const sampler = gl.createSampler();
      const side = compare === null ? gl.NEAREST : gl.LINEAR;
      [[gl.TEXTURE_MIN_FILTER, side], [gl.TEXTURE_MAG_FILTER, side], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, compare === null ? gl.NONE : gl.COMPARE_REF_TO_TEXTURE]].forEach(([name, value]) => gl.samplerParameteri(sampler, name, value));
      if (compare !== null) gl.samplerParameteri(sampler, gl.TEXTURE_COMPARE_FUNC, compare);
      return sampler;
    });
  }

  resize(size) {
    if (size === this.size) return;
    const { gl } = this;
    this.drop();
    this.size = size;
    this.texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, size, size, LAYERS.length);
    this.frames = LAYERS.map((_, layer) => {
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, this.texture, 0, layer);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('This graphics card cannot hold shadows');
      return frame;
    });
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    this.kept = null;
  }

  static across(toward) {
    const forward = Vec.scale(toward, -1);
    const right = Vec.unit(Vec.cross(forward, [0, 1, 0]));
    return { forward, right, up: Vec.cross(right, forward) };
  }

  static straight(toward, center, { half, range }, size) {
    const { forward, right, up } = ShadowMap.across(toward);
    const texel = (2 * half) / size;
    const snap = (value) => Math.round(value / texel) * texel;
    const [x, y, z] = [snap(Vec.dot(right, center)), snap(Vec.dot(up, center)), Vec.dot(forward, center)];
    const deep = 2 / range;
    return new Float32Array([
      right[0] / half, up[0] / half, forward[0] * deep, 0,
      right[1] / half, up[1] / half, forward[1] * deep, 0,
      right[2] / half, up[2] / half, forward[2] * deep, 0,
      -x / half, -y / half, -z * deep, 1,
    ]);
  }

  static lamp(at, look) {
    const { fov, near } = shade.lamp;
    return new Eye({ at, look, fov, near }, { width: 1, height: 1 }).matrix;
  }

  draw(layer, cast) {
    const { gl, size } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frames[LAYERS.indexOf(layer)]);
    gl.viewport(0, 0, size, size);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 2);
    cast();
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  bind() {
    const { gl } = this;
    [units.shade, units.shadeDepth].forEach((unit, index) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texture);
      gl.bindSampler(unit, this.samplers[index]);
    });
  }

  unbind() {
    const { gl } = this;
    [units.shade, units.shadeDepth].forEach((unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    });
  }

  drop() {
    const { gl } = this;
    this.frames?.forEach((frame) => gl.deleteFramebuffer(frame));
    if (this.texture) gl.deleteTexture(this.texture);
    this.frames = null;
    this.texture = null;
  }

  free() {
    this.drop();
    this.samplers.forEach((sampler) => this.gl.deleteSampler(sampler));
  }
}
