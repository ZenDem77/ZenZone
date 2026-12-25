import { CONFIG } from '../../../../data/config.js';
import { LENS } from '../../../../data/worldEnd/lens.js';
import { SceneTrouble } from '../../../SceneTrouble.js';

export class Canvas3D {
  constructor(context = LENS.context) {
    this.element = document.createElement('canvas');
    const gl = Canvas3D.open(this.element, context);
    this.gl = gl;
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.empty = gl.createVertexArray();
    this.held = null;
    this.resize(1);
  }

  static open(element, context = LENS.context) {
    const gl = element.getContext('webgl2', context);
    if (!gl) throw new SceneTrouble('missing', 'This browser has no fast WebGL 2');
    if (!LENS.bright.some((name) => gl.getExtension(name))) throw new SceneTrouble('missing', 'This graphics card cannot draw bright light');
    return gl;
  }

  static probe() {
    Canvas3D.open(document.createElement('canvas')).getExtension('WEBGL_lose_context')?.loseContext();
  }

  get lost() {
    return this.gl.isContextLost();
  }

  resize(size) {
    const { width, height } = CONFIG.canvas;
    this.free();
    this.size = size;
    this.width = Math.round(width * size);
    this.height = Math.round(height * size);
    Object.assign(this.element, { width: this.width, height: this.height });
    this.scene = this.target(this.width, this.height);
    this.chain = LENS.bloom.steps.map((step) => this.target(Math.ceil(this.width / step), Math.ceil(this.height / step)));
    this.build();
  }

  free() {
    const { gl, held } = this;
    held?.frames.forEach((frame) => gl.deleteFramebuffer(frame));
    held?.buffers.forEach((buffer) => gl.deleteRenderbuffer(buffer));
    held?.textures.forEach((texture) => gl.deleteTexture(texture));
    this.held = { frames: [], buffers: [], textures: [] };
  }

  drop() {
    this.free();
    this.gl.deleteVertexArray(this.empty);
  }

  build() {
    const { gl, width, height, held } = this;
    const known = [...gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)];
    const samples = Math.max(0, ...known.filter((count) => count <= LENS.samples));
    this.smooth = gl.createFramebuffer();
    held.frames.push(this.smooth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smooth);
    [[gl.COLOR_ATTACHMENT0, gl.RGBA16F], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]].forEach(([slot, format]) => {
      const buffer = gl.createRenderbuffer();
      held.buffers.push(buffer);
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, buffer);
    });
    this.verify();
  }

  verify() {
    const { gl } = this;
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new SceneTrouble('missing', 'This graphics card cannot hold the 3D picture');
  }

  target(width, height) {
    const { gl, held } = this;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([name, value]) => gl.texParameteri(gl.TEXTURE_2D, name, value));
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    held.textures.push(texture);
    held.frames.push(frame);
    this.verify();
    return { texture, frame, width, height };
  }

  begin() {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smooth);
    gl.viewport(0, 0, this.width, this.height);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
  }

  cover() {
    const { gl } = this;
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  square() {
    const { gl } = this;
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  glowing(draw) {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    draw();
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  show(texture, unit = 0) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }

  into(target) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.frame ?? null);
    gl.viewport(0, 0, target?.width ?? this.width, target?.height ?? this.height);
  }

  finish(programs, settings) {
    const { scene, chain } = this;
    this.resolve();
    this.bloom(scene, programs);
    this.into(null);
    this.show(scene.texture, 0);
    this.show(chain[0].texture, 1);
    programs.lens.use({ uTexture: { unit: 0 }, uGlow: { unit: 1 }, ...settings });
    this.cover();
  }

  resolve() {
    const { gl, scene, width, height } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.smooth);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.frame);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
  }

  bloom(source, programs) {
    this.gather(source, programs);
    this.spread(programs);
  }

  gather(source, { shrink }) {
    const { chain } = this;
    let from = source;
    shrink.use({ uTexture: { unit: 0 } });
    chain.forEach((to, index) => {
      this.into(to);
      this.show(from.texture);
      shrink.set({ uStep: [1 / from.width, 1 / from.height], uCut: index ? 0 : LENS.bloom.cut });
      this.cover();
      from = to;
    });
  }

  spread({ grow }) {
    const { gl, chain } = this;
    grow.use({ uTexture: { unit: 0 } });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let index = chain.length - 1; index > 0; index--) {
      this.into(chain[index - 1]);
      this.show(chain[index].texture);
      grow.set({ uStep: [1 / chain[index].width, 1 / chain[index].height], uGain: LENS.bloom.gain });
      this.cover();
    }
    gl.disable(gl.BLEND);
  }
}
