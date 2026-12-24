import { SeededRandom } from '../../../../render/SeededRandom.js';

export class Texture {
  constructor(gl, unit, kind = gl.TEXTURE_2D) {
    this.gl = gl;
    this.unit = unit;
    this.kind = kind;
    this.handle = gl.createTexture();
  }

  bind() {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + this.unit);
    gl.bindTexture(this.kind, this.handle);
    return this;
  }

  free() {
    this.gl.deleteTexture(this.handle);
  }

  fill(source, { wrap, smooth = true, blended = true, premultiplied = false } = {}) {
    const { gl } = this;
    this.bind();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiplied);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (blended) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, blended ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ?? gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap ?? gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp && blended) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return this;
  }

  static noise(gl, unit, seed) {
    const texture = new Texture(gl, unit, gl.TEXTURE_3D);
    const random = new SeededRandom(seed);
    const data = Uint8Array.from({ length: 64 ** 3 * 4 }, () => random.next() * 256);
    texture.bind();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 64, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((side) => gl.texParameteri(gl.TEXTURE_3D, side, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach((side) => gl.texParameteri(gl.TEXTURE_3D, side, gl.REPEAT));
    return texture;
  }
}
