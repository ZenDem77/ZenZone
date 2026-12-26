import { SeededRandom } from '../../render/SeededRandom.js';
import { FLAT } from '../../data/worldEnd/flat.js';
import { PictureShelf } from '../../render/PictureShelf.js';
import { Track } from './Track.js';

export class RoomCard {
  constructor(room) {
    const { width, height, border, strips, seed } = FLAT.card;
    this.room = room;
    this.shelf = new PictureShelf();
    const random = new SeededRandom(seed);
    this.height = height + border * 2;
    this.width = width + border * 2;
    this.sharpness = this.picture.width / this.width;
    let drift = 0;
    this.edge = Array.from({ length: strips + 1 }, (_, index) => {
      drift = drift * 0.72 + random.range(-13, 13);
      return (index % 3 === 0 ? random.range(-9, 9) : 0) + drift;
    });
    this.fibers = Array.from({ length: strips + 1 }, () => [random.range(2, 8), random.range(2, 8)]);
  }

  get picture() {
    return this.shelf.take('card', () => RoomCard.frame(this.room()));
  }

  static frame(picture) {
    const { width, height, border, paper, line } = FLAT.card;
    const canvas = document.createElement('canvas');
    const scale = 1280 / width;
    canvas.width = (width + border * 2) * scale;
    canvas.height = (height + border * 2) * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.roundRect(0, 0, width + border * 2, height + border * 2, 9);
    ctx.fill();
    ctx.drawImage(picture, border, border, width, height);
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.strokeRect(border, border, width, height);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(border / 2, border / 2, width + border, height + border);
    return canvas;
  }

  tearAt(y) {
    const last = this.edge.length - 1;
    return this.edge[Math.min(last, Math.max(0, Math.round((y / this.height) * last)))];
  }

  spread(y, share) {
    const { open, curl, start } = FLAT.card;
    const tip = this.height * 1.1 * Math.min(1, share * 1.25);
    const wide = open * (start + (1 - start) * share ** 1.6);
    const loose = open * Math.max(0, share - 0.8) * 5;
    return y >= tip ? 0 : wide * ((tip - y) / this.height) ** curl + loose;
  }

  gap(share) {
    const steps = this.edge.length - 1;
    const left = [];
    const right = [];
    for (let index = 0; index <= steps; index++) {
      const y = (index / steps) * this.height;
      const apart = this.spread(y, share);
      if (apart <= 0) break;
      const middle = this.edge[index];
      left.push({ x: middle - apart, y: y - this.height / 2 });
      right.push({ x: middle + apart, y: y - this.height / 2 });
    }
    return [...left, ...right.reverse()];
  }

  render(ctx, share, { sheen = null } = {}) {
    const { strips, fiber, fiberShade } = FLAT.card;
    const { picture, width, height, sharpness: scale } = this;
    const tall = height / strips;
    ctx.save();
    ctx.translate(0, -height / 2);
    if (share <= 0) ctx.drawImage(picture, -width / 2, 0, width, height);
    for (let index = 0; index < strips && share > 0; index++) {
      const y = index * tall;
      const apart = this.spread(y, share);
      const middle = width / 2 + this.edge[index];
      const lift = apart * 0.05;
      ctx.drawImage(picture, 0, y * scale, middle * scale, tall * scale, -width / 2 - apart, y - lift, middle, tall + 0.7);
      ctx.drawImage(picture, middle * scale, y * scale, (width - middle) * scale, tall * scale, this.edge[index] + apart, y - lift, width - middle, tall + 0.7);
      if (apart <= 0) continue;
      const [a, b] = this.fibers[index];
      const grow = Math.min(1, apart / 12);
      ctx.fillStyle = fiberShade;
      ctx.fillRect(this.edge[index] - apart - 1, y - lift, (a + 3) * grow, tall + 0.7);
      ctx.fillRect(this.edge[index] + apart - (b + 3) * grow + 1, y - lift, (b + 3) * grow, tall + 0.7);
      ctx.fillStyle = fiber;
      ctx.fillRect(this.edge[index] - apart - 1, y - lift, a * grow, tall + 0.7);
      ctx.fillRect(this.edge[index] + apart - b * grow + 1, y - lift, b * grow, tall + 0.7);
    }
    ctx.restore();
    if (sheen !== null) this.renderSheen(ctx, sheen);
  }

  renderSheen(ctx, share) {
    if (share <= 0 || share >= 1) return;
    const { width, height } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-width / 2, -height / 2, width, height);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 * Math.sin(share * Math.PI);
    const x = -width / 2 + (width + 240) * share - 120;
    const band = ctx.createLinearGradient(x - 70, 0, x + 70, 40);
    band.addColorStop(0, '#ffffff00');
    band.addColorStop(0.5, '#cdbcff');
    band.addColorStop(1, '#ffffff00');
    ctx.fillStyle = band;
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.restore();
  }

  half(side) {
    const { height, width } = this;
    const steps = this.edge.length - 1;
    const torn = this.edge.map((x, index) => ({ x, y: (index / steps) * height - height / 2 }));
    const along = (from, to, count) => Array.from({ length: count }, (_, index) => ({ x: from.x + ((to.x - from.x) * (index + 1)) / count, y: from.y + ((to.y - from.y) * (index + 1)) / count }));
    const low = { x: (side * width) / 2, y: height / 2 };
    const high = { x: (side * width) / 2, y: -height / 2 };
    return [...torn, ...along(torn.at(-1), low, 18), ...along(low, high, 24), ...along(high, torn[0], 18)];
  }

  static glint(time, start, end) {
    return Track.ramp(time, start, end);
  }
}
