import { CONFIG } from '../../data/config.js';
import { PictureShelf } from '../../render/PictureShelf.js';
import { SeededRandom } from '../../render/SeededRandom.js';

export class BookRenderer {
  constructor(shift = 0) {
    this.shift = shift;
    this.shelf = new PictureShelf();
  }

  get settings() {
    return CONFIG.characterScreen.book;
  }

  get rect() {
    const { width, height } = this.settings;
    return { x: (CONFIG.canvas.width - width) / 2 - this.shift, y: (CONFIG.canvas.height - height) / 2, width, height };
  }

  get spineX() {
    const { rect } = this;
    return rect.x + rect.width / 2;
  }

  get pages() {
    const { rect } = this;
    const { width, height } = this.settings.page;
    const y = rect.y + (rect.height - height) / 2;
    return {
      left: { x: this.spineX - width, y, width, height },
      right: { x: this.spineX, y, width, height },
    };
  }

  paintBase() {
    const { width, height, page, bookSeed } = this.settings;
    const random = new SeededRandom(bookSeed);
    const base = this.canvas(width, height);
    const ctx = base.getContext('2d');
    this.drawCover(ctx);
    const offsetX = width / 2;
    const offsetY = (height - page.height) / 2;
    this.drawPage(ctx, offsetX - page.width, offsetY, 'left', this.pagePath('left', random.fork(1)), random.fork(3));
    this.drawPage(ctx, offsetX, offsetY, 'right', this.pagePath('right', random.fork(2)), random.fork(4));
    return base;
  }

  paintRightPage() {
    const { page, bookSeed } = this.settings;
    const random = new SeededRandom(bookSeed);
    const rightPage = this.canvas(page.width, page.height);
    this.drawPage(rightPage.getContext('2d'), 0, 0, 'right', this.pagePath('right', random.fork(2)), random.fork(4));
    return rightPage;
  }

  canvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  render(ctx) {
    const { rect } = this;
    ctx.drawImage(this.shelf.take('base', () => this.paintBase()), rect.x, rect.y);
  }

  renderRightPage(ctx, { x, y, width, height } = this.pages.right) {
    ctx.drawImage(this.shelf.take('right', () => this.paintRightPage()), x, y, width, height);
  }

  drawCover(ctx) {
    const { width, height, cover } = this.settings;
    const half = cover.edgeWidth / 2;
    ctx.save();
    ctx.fillStyle = cover.color;
    ctx.strokeStyle = cover.edge;
    ctx.lineWidth = cover.edgeWidth;
    ctx.beginPath();
    ctx.roundRect(half, half, width - cover.edgeWidth, height - cover.edgeWidth, cover.radius);
    ctx.fill();
    ctx.stroke();
    const { stitch } = cover;
    ctx.strokeStyle = stitch.color;
    ctx.lineWidth = stitch.width;
    ctx.setLineDash(stitch.dash);
    ctx.beginPath();
    ctx.roundRect(stitch.inset, stitch.inset, width - stitch.inset * 2, height - stitch.inset * 2, Math.max(0, cover.radius - stitch.inset / 2));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    [[0, 0, 1, 1], [width, 0, -1, 1], [0, height, 1, -1], [width, height, -1, -1]].forEach(([x, y, sx, sy]) => this.drawCap(ctx, x, y, sx, sy));
  }

  drawCap(ctx, x, y, sx, sy) {
    const { cap } = this.settings.cover;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.fillStyle = cap.color;
    ctx.strokeStyle = cap.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, 1);
    ctx.lineTo(cap.size, 1);
    ctx.quadraticCurveTo(cap.size * 0.42, cap.size * 0.42, 1, cap.size);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cap.outline;
    ctx.beginPath();
    ctx.arc(cap.size * 0.28, cap.size * 0.28, cap.rivet, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  pagePath(side, random) {
    const { width, height, jitterStep, jitter, notches } = this.settings.page;
    const total = width * 2 + height;
    const count = random.int(notches.min, notches.max);
    const cuts = Array.from({ length: count }, () => ({
      at: random.range(total * 0.08, total * 0.92),
      depth: random.range(notches.depth.min, notches.depth.max),
      width: random.range(notches.width.min, notches.width.max),
    }));
    const pointAt = (distance, inward) => {
      if (distance <= width) return { x: distance, y: inward };
      if (distance <= width + height) return { x: width - inward, y: distance - width };
      return { x: width - (distance - width - height), y: height - inward };
    };
    const points = [{ x: 0, y: 0 }];
    for (let distance = jitterStep; distance < total; distance += jitterStep) {
      const cut = cuts.find((candidate) => Math.abs(candidate.at - distance) < jitterStep / 2);
      if (cut) {
        points.push(pointAt(distance - cut.width / 2, random.range(-jitter, jitter)));
        points.push(pointAt(distance, cut.depth));
        points.push(pointAt(distance + cut.width / 2, random.range(-jitter, jitter)));
        continue;
      }
      points.push(pointAt(distance, random.range(-jitter, jitter)));
    }
    points.push({ x: 0, y: height });
    return side === 'right' ? points : points.map((point) => ({ x: width - point.x, y: point.y }));
  }

  tracePath(ctx, points) {
    ctx.beginPath();
    points.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
    ctx.closePath();
  }

  drawPage(ctx, x, y, side, points, random) {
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
    this.drawBurn(ctx, side);
    this.drawStains(ctx, random.fork(5));
    this.drawFibers(ctx, random.fork(6));
    this.drawGutter(ctx, side);
    ctx.restore();
  }

  drawBurn(ctx, side) {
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
    if (side === 'right') band(width, 0, width - burn.width, 0, [width - burn.width, 0, burn.width, height]);
    else band(0, 0, burn.width, 0, [0, 0, burn.width, height]);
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

  drawGutter(ctx, side) {
    const { width, height, gutterShadow } = this.settings.page;
    const edge = side === 'right' ? 0 : width;
    const inner = side === 'right' ? gutterShadow.width : width - gutterShadow.width;
    const gradient = ctx.createLinearGradient(edge, 0, inner, 0);
    gradient.addColorStop(0, `rgba(0, 0, 0, ${gutterShadow.opacity})`);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(Math.min(edge, inner), 0, gutterShadow.width, height);
  }

  rgba(hex, alpha) {
    const value = parseInt(hex.slice(1), 16);
    return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
  }
}
