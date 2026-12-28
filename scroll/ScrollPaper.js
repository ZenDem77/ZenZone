import { KATANA_BOOK } from '../data/katana/book.js';
import { SCROLL_PAGE } from '../data/katana/scrollPage.js';
import { PictureShelf } from '../render/PictureShelf.js';
import { SeededRandom } from '../render/SeededRandom.js';

const EDGE = 16;

export class ScrollPaper {
  constructor(seed = SCROLL_PAGE.sheet.seed, { colors, wraps } = KATANA_BOOK) {
    Object.assign(this, { seed, colors, wraps });
    this.sheets = new PictureShelf();
  }

  render(ctx, x, y, width, height) {
    ctx.drawImage(this.sheets.take(`${width}x${height}`, () => this.build(width, height)), x - EDGE, y - EDGE);
  }

  build(width, height) {
    const random = new SeededRandom(this.seed);
    const canvas = document.createElement('canvas');
    canvas.width = width + EDGE * 2;
    canvas.height = height + EDGE * 2;
    const ctx = canvas.getContext('2d');
    ctx.translate(EDGE, EDGE);
    const outline = this.outline(width, height, random.fork(1));
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = this.colors.edge;
    this.trace(ctx, outline);
    ctx.fill();
    ctx.restore();
    ctx.save();
    this.trace(ctx, outline);
    ctx.clip();
    this.paint(ctx, width, height, random.fork(2));
    ctx.restore();
    ctx.strokeStyle = this.colors.edge;
    ctx.lineWidth = 2;
    this.trace(ctx, outline);
    ctx.stroke();
    this.border(ctx, width, height, random.fork(3));
    return canvas;
  }

  outline(width, height, random) {
    const { jitter, step } = SCROLL_PAGE.sheet;
    const points = [];
    const side = (length, place) => { for (let at = 0; at < length; at += step) points.push(place(at, random.range(0, jitter))); };
    side(width, (at, inward) => ({ x: at, y: inward }));
    side(height, (at, inward) => ({ x: width - inward, y: at }));
    side(width, (at, inward) => ({ x: width - at, y: height - inward }));
    side(height, (at, inward) => ({ x: inward, y: height - at }));
    return points;
  }

  trace(ctx, points) {
    ctx.beginPath();
    points.forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
  }

  paint(ctx, width, height, random) {
    const { colors, wraps } = this;
    const { fibers, washes } = SCROLL_PAGE.sheet;
    const reach = Math.max(height * 0.78, wraps ? width * wraps.lit : 0);
    const light = ctx.createRadialGradient(width * 0.5, height * 0.34, 20, width * 0.5, height * 0.42, reach);
    light.addColorStop(0, colors.paper);
    light.addColorStop(0.6, colors.deep);
    light.addColorStop(1, colors.rim ?? colors.edge);
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);
    for (let index = 0; index < washes; index++) {
      const radius = random.range(60, 150);
      const x = random.range(0, width);
      const y = random.range(0, height);
      const wash = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius);
      const color = index % 2 ? colors.edge : colors.faint;
      wash.addColorStop(0, `${color}22`);
      wash.addColorStop(1, `${color}00`);
      ctx.fillStyle = wash;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    if (wraps) this.wrap(ctx, width, height, random.fork(9));
    ctx.strokeStyle = colors.fiber;
    ctx.lineWidth = 0.8;
    for (let index = 0; index < fibers; index++) {
      const x = random.range(0, width);
      const y = random.range(0, height);
      const angle = random.range(0, Math.PI);
      const length = random.range(4, 15);
      ctx.globalAlpha = random.range(0.03, 0.13);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(angle) * length * 0.5 + random.range(-2, 2), y + Math.sin(angle) * length * 0.5, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  wrap(ctx, width, height, random) {
    const { every, lean, stains, stain, tall, line, shade: depth } = this.wraps;
    for (let y = -lean; y < height + every; y += every * random.range(0.85, 1.15)) {
      const from = y + random.range(-6, 6);
      const to = y + lean + random.range(-6, 6);
      const shade = ctx.createLinearGradient(0, from, 0, from + 16);
      shade.addColorStop(0, `rgba(40, 24, 18, ${depth})`);
      shade.addColorStop(1, 'rgba(40, 24, 18, 0)');
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(0, from);
      ctx.lineTo(width, to);
      ctx.lineTo(width, to + 16);
      ctx.lineTo(0, from + 16);
      ctx.fill();
      ctx.strokeStyle = this.colors.line;
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = line;
      ctx.beginPath();
      ctx.moveTo(0, from);
      ctx.lineTo(width, to);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (let index = 0; index < stains; index++) {
      const side = index % 2 ? width : 0;
      const x = side + random.range(-36, 36);
      const y = random.range(height * 0.1, height * 0.95);
      const radius = random.range(30, 78) * Math.min(1, height / tall);
      const spot = ctx.createRadialGradient(x, y, 0, x, y, radius);
      spot.addColorStop(0, `${stain}77`);
      spot.addColorStop(0.72, `${stain}55`);
      spot.addColorStop(0.82, `${stain}22`);
      spot.addColorStop(1, `${stain}00`);
      ctx.fillStyle = spot;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  }

  border(ctx, width, height, random) {
    const inset = 9;
    ctx.strokeStyle = this.colors.line;
    ctx.lineCap = 'round';
    for (const [x1, y1, x2, y2] of [[inset + 14, inset, width - inset - 14, inset], [inset + 14, height - inset, width - inset - 14, height - inset], [inset, inset + 14, inset, height - inset - 14], [width - inset, inset + 14, width - inset, height - inset - 14]]) {
      let at = 0;
      const length = Math.hypot(x2 - x1, y2 - y1);
      while (at < length) {
        const long = Math.min(length - at, random.range(40, 130));
        const from = at / length;
        const to = (at + long) / length;
        ctx.globalAlpha = random.range(0.25, 0.55);
        ctx.lineWidth = random.range(0.7, 1.5);
        ctx.beginPath();
        ctx.moveTo(x1 + (x2 - x1) * from, y1 + (y2 - y1) * from);
        ctx.lineTo(x1 + (x2 - x1) * to, y1 + (y2 - y1) * to);
        ctx.stroke();
        at += long + random.range(1, 7);
      }
    }
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.3;
    for (const [x, y, turn] of [[inset + 5, inset + 5, 0], [width - inset - 5, inset + 5, 1], [width - inset - 5, height - inset - 5, 2], [inset + 5, height - inset - 5, 3]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((turn * Math.PI) / 2);
      ctx.beginPath();
      ctx.arc(0, 0, 7, Math.PI * 0.95, Math.PI * 1.55 + Math.PI * 0.45);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
