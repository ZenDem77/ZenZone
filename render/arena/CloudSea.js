import { STONE_PALM } from '../../data/pash/palm.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { MapRenderer } from '../MapRenderer.js';
import { PictureShelf } from '../PictureShelf.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;
const KINDS = 3;
const SHEET = 256;

export class CloudSea {
  constructor() {
    const { seed, clouds: { layers, span } } = STONE_PALM;
    const random = new SeededRandom(seed);
    this.time = 0;
    this.shelf = new PictureShelf();
    this.layers = layers.map((layer) => ({
      ...layer,
      puffs: Array.from({ length: layer.count }, (_, index) => ({ x: random.range(-span, span), y: -span + ((index + random.next()) / layer.count) * span * 2, size: random.range(...layer.size), kind: index % KINDS })),
    }));
  }

  update(dt, hurry) {
    this.time += dt * (1 + (STONE_PALM.clouds.hurry - 1) * hurry);
  }

  picture(kind) {
    return this.shelf.take(kind, () => {
      const { colors, seed } = STONE_PALM;
      const canvas = MapRenderer.createCanvas(SHEET * 2, SHEET);
      const ctx = canvas.getContext('2d');
      const random = new SeededRandom(seed + kind + 1);
      const lumps = Array.from({ length: 9 }, (_, index) => {
        const share = (index + 0.5) / 9;
        return { x: SHEET * (0.3 + share * 1.4), y: SHEET * (0.56 - 0.1 * Math.sin(share * Math.PI) + random.range(-0.05, 0.05)), size: SHEET * (0.1 + 0.17 * Math.sin(share * Math.PI) + random.range(0, 0.05)) };
      });
      [[colors.cloudDark, 12, 1.02], [colors.cloud, 0, 1], [colors.cloudLight, -12, 0.74]].forEach(([color, drop, grow]) => {
        ctx.fillStyle = color;
        lumps.forEach(({ x, y, size }) => {
          ctx.beginPath();
          ctx.ellipse(x, y + drop, size * 1.25 * grow, size * grow, 0, 0, TAU);
          ctx.fill();
        });
      });
      return canvas;
    });
  }

  render(ctx, eye, view) {
    const { colors, peaks, clouds: { span } } = STONE_PALM;
    const sky = ctx.createLinearGradient(0, view.top, 0, view.bottom);
    sky.addColorStop(0, colors.skyTop);
    sky.addColorStop(1, colors.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
    const [far, near] = this.layers;
    this.renderLayer(ctx, far, eye, view, span);
    peaks.forEach(([x, y, size]) => CloudSea.peak(ctx, x + eye.x * 0.5, y + eye.y * 0.5, size));
    this.renderLayer(ctx, near, eye, view, span);
  }

  renderLayer(ctx, { puffs, depth, speed, opacity }, eye, view, span) {
    ctx.save();
    ctx.globalAlpha = opacity;
    puffs.slice(0, Math.ceil(puffs.length * Math.max(0.6, Smoothness.look.sparks))).forEach(({ x, y, size, kind }) => {
      const across = ((((x + this.time * speed + span) % (span * 2)) + span * 2) % (span * 2)) - span + eye.x * depth;
      const down = y + eye.y * depth;
      if (across + size < view.left || across - size > view.right || down + size < view.top || down - size > view.bottom) return;
      if (CloudSea.covered({ left: across - size, right: across + size, top: down - size / 2, bottom: down + size / 2 })) return;
      ctx.drawImage(this.picture(kind), across - size, down - size / 2, size * 2, size);
    });
    ctx.restore();
  }

  static covered({ left, top, right, bottom }) {
    return Math.hypot(Math.max(Math.abs(left), Math.abs(right)), Math.max(Math.abs(top), Math.abs(bottom))) <= STONE_PALM.solid;
  }

  static peak(ctx, x, y, size) {
    const { colors } = STONE_PALM;
    const shape = (points, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      points.forEach(([across, down]) => ctx.lineTo(x + across * size, y + down * size));
      ctx.closePath();
      ctx.fill();
    };
    shape([[-1, 0.7], [-0.45, -0.1], [-0.2, -0.15], [0.1, -0.9], [0.45, -0.1], [0.65, -0.05], [1.1, 0.7]], colors.peak);
    shape([[-0.12, -0.35], [0.1, -0.9], [0.32, -0.38], [0.18, -0.3], [0.08, -0.45], [-0.02, -0.26]], colors.snow);
  }
}
