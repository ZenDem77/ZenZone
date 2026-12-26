import { PictureShelf } from '../../render/PictureShelf.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Noise } from './Noise.js';

const WIDTH = 1600;
const HEIGHT = 900;

export class Space {
  constructor(seed) {
    this.seed = seed;
    this.shelf = new PictureShelf();
    const random = new SeededRandom(seed);
    this.stars = Array.from({ length: 420 }, () => ({ x: random.next(), y: random.next(), size: 0.5 + 2.4 * random.next() ** 4, depth: random.range(0.3, 1), phase: random.range(0, 6.28), warm: random.next() > 0.7 }));
  }

  get clouds() {
    return this.shelf.take('clouds', () => Space.nebula(this.seed));
  }

  static nebula(seed) {
    const canvas = document.createElement('canvas');
    const scale = 4;
    canvas.width = WIDTH / scale;
    canvas.height = HEIGHT / scale;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(canvas.width, canvas.height);
    const noise = new Noise(seed);
    for (let row = 0; row < canvas.height; row++) {
      for (let column = 0; column < canvas.width; column++) {
        const x = column / canvas.width;
        const y = row / canvas.height;
        const drift = noise.layered(x * 3, y * 2, 3) - 0.5;
        const puff = noise.layered(x * 5 + drift * 2.6, y * 3.4 + drift * 2, 5);
        const fine = noise.layered(x * 9 + 40, y * 6 + drift * 4, 4);
        const middle = Math.exp(-(((x - 0.5) / 0.34) ** 2) - ((y - 0.32) / 0.44) ** 2);
        const glow = Math.max(0, puff - 0.42) * 2.4 * (0.35 + 0.9 * middle);
        const at = (row * canvas.width + column) * 4;
        image.data[at] = 7 + glow * 86 + middle * 26 + fine * 5;
        image.data[at + 1] = 4 + glow * 36 + middle * 9 + fine * 3;
        image.data[at + 2] = 20 + glow * 172 + middle * 62 + fine * 14;
        image.data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }

  render(ctx, time, { zoom = 1, x = 0, y = 0 } = {}) {
    ctx.save();
    ctx.translate(640, 360);
    ctx.scale(1 + (zoom - 1) * 0.12, 1 + (zoom - 1) * 0.12);
    ctx.translate(-x * 0.06, -y * 0.06);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.clouds, -WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#ffffff';
    for (const star of this.stars) {
      const reach = 1 + (zoom - 1) * 0.3 * star.depth;
      const sx = 640 + ((star.x - 0.5) * WIDTH - x * 0.12 * star.depth) * reach;
      const sy = 360 + ((star.y - 0.5) * HEIGHT - y * 0.12 * star.depth) * reach;
      ctx.globalAlpha = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(time * 2.4 + star.phase));
      ctx.fillStyle = star.warm ? '#ffe9cf' : '#e4dcff';
      if (star.size > 1.9) Space.sparkle(ctx, sx, sy, star.size * 3.4);
      else ctx.fillRect(sx - star.size / 2, sy - star.size / 2, star.size, star.size);
    }
    ctx.restore();
  }

  static sparkle(ctx, x, y, size) {
    ctx.beginPath();
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * Math.PI * 2;
      const reach = index % 2 ? size * 0.13 : size;
      ctx[index ? 'lineTo' : 'moveTo'](x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    ctx.fill();
  }
}
