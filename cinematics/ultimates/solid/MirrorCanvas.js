import { MorningCanvas } from '../../morning/solid/MorningCanvas.js';

export class MirrorCanvas extends MorningCanvas {
  resize(size) {
    super.resize(size);
    const { width, height, glass: { share } } = this;
    this.mirror = this.room(Math.ceil(width * share), Math.ceil(height * share));
  }

  room(width, height) {
    const { gl, held } = this;
    const target = this.target(width, height);
    const buffer = gl.createRenderbuffer();
    held.buffers.push(buffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, buffer);
    this.verify();
    return target;
  }

  reflect(draw) {
    const { gl } = this;
    this.into(this.mirror);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.frontFace(gl.CW);
    draw();
    gl.frontFace(gl.CCW);
    this.show(this.mirror.texture, this.glass.unit);
  }
}
