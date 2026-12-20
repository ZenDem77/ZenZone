import { CONFIG } from '../data/config.js';
import { BookRenderer } from '../ui/character/BookRenderer.js';
import { SeededRandom } from '../render/SeededRandom.js';

export class ParchmentRenderer extends BookRenderer {
  constructor(seed) {
    super();
    this.seed = seed;
    this.size = { width: 0, height: 0 };
    this.cache = new Map();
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
    const key = `${width}x${height}`;
    if (!this.cache.has(key)) this.cache.set(key, this.buildSheet(width, height));
    return this.cache.get(key);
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
    this.drawPage(ctx, margin, margin, 'right', points, random.fork(2));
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

  drawBurn(ctx, side) {
    super.drawBurn(ctx, side);
    this.drawScorch(ctx, new SeededRandom(this.seed).fork(3));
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

  drawGutter() {}
}
