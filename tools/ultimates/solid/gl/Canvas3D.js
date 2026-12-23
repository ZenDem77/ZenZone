import { LENS } from '../../data/lens.js';

export class Canvas3D {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.element = document.createElement('canvas');
    this.element.width = width;
    this.element.height = height;
    const gl = this.element.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This browser has no WebGL 2');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This graphics card cannot draw bright light');
    gl.getExtension('OES_texture_float_linear');
    this.gl = gl;
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.empty = gl.createVertexArray();
    this.scene = this.target(width, height);
    this.chain = LENS.bloom.steps.map((step) => this.target(Math.ceil(width / step), Math.ceil(height / step)));
    this.build();
  }

  build() {
    const { gl, width, height } = this;
    const samples = Math.min(LENS.samples, gl.getParameter(gl.MAX_SAMPLES));
    this.smooth = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smooth);
    [[gl.COLOR_ATTACHMENT0, gl.RGBA16F], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]].forEach(([slot, format]) => {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, buffer);
    });
  }

  target(width, height) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([name, value]) => gl.texParameteri(gl.TEXTURE_2D, name, value));
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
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

  finish({ shrink, grow, lens }, settings) {
    const { gl, scene, chain, width, height } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.smooth);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.frame);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
    let from = scene;
    shrink.use({ uTexture: { unit: 0 } });
    chain.forEach((to, index) => {
      this.into(to);
      this.show(from.texture);
      shrink.set({ uStep: [1 / from.width, 1 / from.height], uCut: index ? 0 : LENS.bloom.cut });
      this.cover();
      from = to;
    });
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
    this.into(null);
    this.show(scene.texture, 0);
    this.show(chain[0].texture, 1);
    lens.use({ uTexture: { unit: 0 }, uGlow: { unit: 1 }, ...settings });
    this.cover();
  }
}
