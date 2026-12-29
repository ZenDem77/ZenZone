import { CONFIG } from '../data/config.js';
import { PictureShelf } from '../render/PictureShelf.js';
import { SeededRandom } from '../render/SeededRandom.js';

export class ParchmentRenderer {
  constructor(seed) {
    this.seed = seed;
    this.shelf = new PictureShelf();
    this.size = { width: 0, height: 0 };
  }

  get settings() {
    return { page: { ...CONFIG.characterScreen.book.page, ...CONFIG.guide.parchment, ...this.size } };
  }

  get margin() {
    const { shadow } = CONFIG.guide.parchment;
    return shadow.blur + shadow.offsetY;
  }

  render(ctx, x, y, width, height) {
    const sheet = this.sheet(Math.round(width), Math.round(height));
    ctx.drawImage(sheet, x - this.margin, y - this.margin);
  }

  sheet(width, height) {
    return this.shelf.take(`${width}x${height}`, () => this.buildSheet(width, height));
  }

  buildSheet(width, height) {
    this.size = { width, height };
    const { margin } = this;
    const { shadow } = CONFIG.guide.parchment;
    const random = new SeededRandom(this.seed);
    const sheet = this.canvas(width + margin * 2, height + margin * 2);
    const ctx = sheet.getContext('2d');
    const points = this.notePath(random.fork(1));
    ctx.save();
    ctx.translate(margin, margin);
    ctx.shadowColor = shadow.color;
    ctx.shadowBlur = shadow.blur;
    ctx.shadowOffsetY = shadow.offsetY;
    ctx.fillStyle = this.settings.page.edge;
    this.tracePath(ctx, points);
    ctx.fill();
    ctx.restore();
    this.drawPage(ctx, margin, margin, points, random.fork(2));
    return sheet;
  }

  notePath(random) {
    const { width, height, jitterStep, jitter, notches } = this.settings.page;
    const total = (width + height) * 2;
    const count = random.int(notches.min, notches.max);
    const cuts = Array.from({ length: count }, () => ({
      at: random.range(total * 0.05, total * 0.95),
      depth: random.range(notches.depth.min, notches.depth.max),
      width: random.range(notches.width.min, notches.width.max),
    }));
    const pointAt = (distance, inward) => {
      if (distance <= width) return { x: distance, y: inward };
      if (distance <= width + height) return { x: width - inward, y: distance - width };
      if (distance <= width * 2 + height) return { x: width - (distance - width - height), y: height - inward };
      return { x: inward, y: height - (distance - width * 2 - height) };
    };
    const points = [];
    for (let distance = 0; distance < total; distance += jitterStep) {
      const cut = cuts.find((candidate) => Math.abs(candidate.at - distance) < jitterStep / 2);
      if (cut) {
        points.push(pointAt(distance - cut.width / 2, random.range(0, jitter)));
        points.push(pointAt(distance, cut.depth));
        points.push(pointAt(distance + cut.width / 2, random.range(0, jitter)));
        continue;
      }
      points.push(pointAt(distance, random.range(0, jitter)));
    }
    return points;
  }

  canvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  tracePath(ctx, points) {
    ctx.beginPath();
    points.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
    ctx.closePath();
  }

  drawPage(ctx, x, y, points, random) {
    const page = this.settings.page;
    const { width, height } = page;
    ctx.save();
    ctx.translate(x, y);
    this.tracePath(ctx, points);
    const shade = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) * 0.7);
    shade.addColorStop(0, page.center);
    shade.addColorStop(1, page.edge);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.clip();
    this.drawBurn(ctx);
    this.drawScorch(ctx, new SeededRandom(this.seed).fork(3));
    this.drawStains(ctx, random.fork(5));
    this.drawFibers(ctx, random.fork(6));
    ctx.restore();
  }

  drawBurn(ctx) {
    const { width, height, burn } = this.settings.page;
    const solid = this.rgba(burn.color, burn.opacity);
    const clear = this.rgba(burn.color, 0);
    const band = (x0, y0, x1, y1, rect) => {
      const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
      gradient.addColorStop(0, solid);
      gradient.addColorStop(1, clear);
      ctx.fillStyle = gradient;
      ctx.fillRect(...rect);
    };
    band(0, 0, 0, burn.width, [0, 0, width, burn.width]);
    band(0, height, 0, height - burn.width, [0, height - burn.width, width, burn.width]);
    band(width, 0, width - burn.width, 0, [width - burn.width, 0, burn.width, height]);
  }

  drawScorch(ctx, random) {
    const { width, height, scorch } = this.settings.page;
    for (let index = 0; index < scorch.count; index++) {
      const radius = random.range(scorch.radius.min, scorch.radius.max);
      const corner = random.int(0, 3);
      const x = corner % 2 === 0 ? random.range(0, radius) : width - random.range(0, radius);
      const y = corner < 2 ? random.range(0, radius) : height - random.range(0, radius);
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, this.rgba(scorch.color, scorch.opacity));
      gradient.addColorStop(1, this.rgba(scorch.color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  }

  drawStains(ctx, random) {
    const { width, height, stains } = this.settings.page;
    const perPage = Math.ceil(stains.count / 2);
    ctx.save();
    ctx.strokeStyle = stains.color;
    for (let index = 0; index < perPage; index++) {
      const radius = random.range(stains.radius.min, stains.radius.max);
      const start = random.range(0, Math.PI * 2);
      ctx.globalAlpha = random.range(stains.opacity.min, stains.opacity.max);
      ctx.lineWidth = random.range(stains.width.min, stains.width.max);
      ctx.beginPath();
      ctx.arc(random.range(radius, width - radius), random.range(radius, height - radius), radius, start, start + random.range(Math.PI * 1.4, Math.PI * 2));
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFibers(ctx, random) {
    const { width, height, fibers } = this.settings.page;
    ctx.save();
    ctx.globalAlpha = fibers.opacity;
    ctx.strokeStyle = fibers.color;
    ctx.lineWidth = fibers.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let index = 0; index < fibers.count / 2; index++) {
      const x = random.range(0, width);
      const y = random.range(0, height);
      const angle = random.range(0, Math.PI * 2);
      const length = random.range(fibers.length.min, fibers.length.max);
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    }
    ctx.stroke();
    ctx.restore();
  }

  rgba(hex, alpha) {
    const value = parseInt(hex.slice(1), 16);
    return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
  }
}
