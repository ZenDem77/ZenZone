import { PictureShelf } from '../../render/PictureShelf.js';
import { Noise } from './Noise.js';

const mirrored = (value) => {
  const folded = Math.abs(value % 2);
  return folded > 1 ? 2 - folded : folded;
};
const step = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export class WorldDisc {
  constructor(map, settings) {
    const { size, light, seed } = settings;
    this.settings = settings;
    const ctx = map.getContext('2d');
    this.source = ctx.getImageData(0, 0, map.width, map.height);
    this.shape = { width: map.width, height: map.height };
    this.shelf = new PictureShelf();
    this.image = ctx.createImageData(size, size);
    this.noise = new Noise(seed);
    const length = Math.hypot(...light);
    this.light = light.map((value) => value / length);
  }

  paint(top, bottom) {
    const { size, spread, shade, cloud, center } = this.settings;
    const { noise, light: [lx, ly, lz], shape: { width, height } } = this;
    const pixels = this.image.data;
    const from = this.source.data;
    const soft = 3 / size;
    for (let row = top; row < bottom; row++) {
      const y = ((row + 0.5) / size) * 2 - 1;
      for (let column = 0; column < size; column++) {
        const x = ((column + 0.5) / size) * 2 - 1;
        const far = Math.sqrt(x * x + y * y);
        if (far >= 1) continue;
        const z = Math.sqrt(1 - far * far);
        const bend = far > 1e-4 ? Math.asin(far) / far / spread : 1 / spread;
        const u = mirrored(center[0] + x * bend * 0.5) * (width - 1);
        const v = mirrored(center[1] + y * bend * 0.5 * (width / height)) * (height - 1);
        const at = (Math.round(v) * width + Math.round(u)) * 4;
        const lit = x * lx + y * ly + z * lz;
        const tone = 0.3 + 0.32 * step(-0.24 - soft, -0.24 + soft, lit) + 0.33 * step(0.12 - soft, 0.12 + soft, lit) + 0.18 * step(0.62 - soft, 0.62 + soft, lit);
        const wide = bend * spread * 2.6;
        const cx = x * wide + 40;
        const cy = y * wide * 1.7 + 40;
        const cover = step(cloud, cloud + 0.018, noise.layered(cx, cy, 5));
        const shadow = step(cloud, cloud + 0.03, noise.layered(cx - lx * 0.1, cy - ly * 0.16, 5)) * (1 - cover);
        const dark = tone * (1 - 0.3 * shadow);
        const night = Math.max(0, 1 - tone);
        const index = (row * size + column) * 4;
        for (let channel = 0; channel < 3; channel++) {
          const ground = from[at + channel] * dark + shade[channel] * night * 0.62;
          const puff = (244 - channel * -4) * (0.42 + 0.58 * tone) + shade[channel] * night * 0.4;
          pixels[index + channel] = ground + (Math.min(255, puff) - ground) * cover * 0.94;
        }
        pixels[index + 3] = 255 * Math.min(1, (1 - far) * size * 0.5);
      }
    }
  }

  finish() {
    this.source = null;
    return this;
  }

  get picture() {
    return this.shelf.take('disc', () => this.develop());
  }

  develop() {
    const { size } = this.settings;
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
    canvas.getContext('2d').putImageData(this.image, 0, 0);
    return canvas;
  }
}
