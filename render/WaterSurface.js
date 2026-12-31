import { CONFIG } from '../data/config.js';
import { Smoothness } from '../systems/Smoothness.js';
import { PictureShelf } from './PictureShelf.js';

export class WaterSurface {
  constructor(pond, random, createCanvas) {
    this.pond = pond;
    this.createCanvas = createCanvas;
    this.causticRandom = random.fork(1);
    this.glints = this.createGlints(random.fork(2));
    this.sparkles = this.createSparkles(random.fork(3));
    this.foamPhase = random.next() * Math.PI * 2;
    this.shelf = new PictureShelf();
  }

  get settings() {
    return CONFIG.water.surface;
  }

  createGlints(random) {
    const { glints } = this.settings;
    return Array.from({ length: Math.round(glints.count * Math.max(1, this.pond.maxRadius / CONFIG.water.crowdRadius)) }, () => ({
      ...this.pond.innerPoint(random, glints.area),
      length: random.range(glints.minLength, glints.maxLength),
      offset: random.next(),
    }));
  }

  createSparkles(random) {
    const { sparkles } = this.settings;
    return Array.from({ length: sparkles.count }, () => ({
      ...this.pond.innerPoint(random, sparkles.area),
      frequency: random.range(sparkles.minFrequency, sparkles.maxFrequency),
      phase: random.next() * Math.PI * 2,
    }));
  }

  buildCaustics(random) {
    const { spacing, jitter, minWidth, maxWidth, color, fadeFrom } = this.settings.caustics;
    const size = Math.ceil(this.pond.maxRadius * 2);
    const canvas = this.createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const cells = Math.ceil(size / spacing) + 1;
    const points = Array.from({ length: cells + 1 }, (_, row) => Array.from({ length: cells + 1 }, (_, column) => ({
      x: (column + (row % 2) / 2) * spacing + random.range(-jitter, jitter),
      y: row * spacing + random.range(-jitter, jitter),
    })));
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    const link = (from, to) => {
      if (!to) return;
      ctx.lineWidth = random.range(minWidth, maxWidth);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo((from.x + to.x) / 2 + random.range(-jitter, jitter), (from.y + to.y) / 2 + random.range(-jitter, jitter), to.x, to.y);
      ctx.stroke();
    };
    points.forEach((row, y) => row.forEach((point, x) => {
      link(point, (x + y) % 2 ? row[x + 1] : null);
      link(point, points[y + 1]?.[x]);
    }));
    const mask = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    mask.addColorStop(0, 'rgba(0, 0, 0, 0)');
    mask.addColorStop(fadeFrom, 'rgba(0, 0, 0, 0.15)');
    mask.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size, size);
    return canvas;
  }

  static near({ left, top, right, bottom }, x, y) {
    const margin = CONFIG.water.detailMargin;
    return x > left - margin && x < right + margin && y > top - margin && y < bottom + margin;
  }

  render(ctx, time, view) {
    ctx.save();
    this.pond.trace(ctx, 0);
    ctx.clip();
    this.renderCaustics(ctx, time);
    const { glitter } = Smoothness.look;
    if (glitter) this.renderGlints(ctx, time, view);
    this.renderFoam(ctx, time);
    ctx.restore();
    if (glitter) this.renderSparkles(ctx, time, view);
  }

  paintStillCaustics(ctx) {
    const canvas = this.buildCaustics(this.causticRandom.fork(1));
    ctx.save();
    this.pond.trace(ctx, 0);
    ctx.clip();
    ctx.globalAlpha = this.settings.caustics.opacity;
    ctx.drawImage(canvas, this.pond.x - canvas.width / 2, this.pond.y - canvas.height / 2);
    ctx.restore();
  }

  renderCaustics(ctx, time) {
    const caustics = this.shelf.take('caustics', () => this.buildCaustics(this.causticRandom.fork(2)));
    const { opacity, turn, pulse } = this.settings.caustics;
    ctx.save();
    ctx.globalAlpha = opacity * (1 + pulse.amount * Math.sin(time * pulse.rate * Math.PI * 2));
    ctx.translate(this.pond.x, this.pond.y);
    ctx.rotate(time * turn);
    ctx.drawImage(caustics, -caustics.width / 2, -caustics.height / 2);
    ctx.restore();
  }

  renderGlints(ctx, time, view) {
    const { period, drift, color, opacity, lineWidth, bend } = this.settings.glints;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    for (const glint of this.glints) {
      if (!WaterSurface.near(view, glint.x, glint.y)) continue;
      const progress = (time / period + glint.offset) % 1;
      const swell = Math.sin(Math.PI * progress);
      const half = (glint.length * (0.5 + swell * 0.5)) / 2;
      const x = glint.x + drift * (progress - 0.5);
      ctx.globalAlpha = opacity * swell;
      ctx.beginPath();
      ctx.moveTo(x - half, glint.y);
      ctx.quadraticCurveTo(x - half / 2, glint.y - bend, x, glint.y);
      ctx.quadraticCurveTo(x + half / 2, glint.y + bend, x + half, glint.y);
      ctx.stroke();
    }
  }

  renderFoam(ctx, time) {
    const { edge, laps } = this.settings.foam;
    const wobble = (angle) => Math.sin(angle * 5 + this.foamPhase + time * edge.rate) + Math.sin(angle * 8 - this.foamPhase - time * edge.rate * 0.7) * 0.6;
    ctx.strokeStyle = this.settings.foam.color;
    ctx.globalAlpha = edge.opacity;
    ctx.lineWidth = edge.width;
    this.pond.trace(ctx, (angle) => -edge.inset + wobble(angle) * edge.wobble, true);
    ctx.stroke();
    ctx.setLineDash(laps.dash);
    ctx.lineWidth = laps.width;
    for (let index = 0; index < laps.count; index++) {
      const progress = (time / laps.period + index / laps.count) % 1;
      ctx.globalAlpha = laps.opacity * Math.sin(Math.PI * progress);
      ctx.lineDashOffset = index * laps.dash[0] * 1.7;
      this.pond.trace(ctx, (angle) => -laps.reach * (1 - progress) ** 1.5 + wobble(angle + index) * laps.wobble, true);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  renderSparkles(ctx, time, view) {
    const { sparkles } = this.settings;
    ctx.save();
    ctx.fillStyle = sparkles.color;
    for (const sparkle of this.sparkles) {
      if (!WaterSurface.near(view, sparkle.x, sparkle.y)) continue;
      const glow = Math.sin(Math.PI * 2 * sparkle.frequency * time + sparkle.phase);
      if (glow <= 0) continue;
      const size = sparkles.size * glow;
      const waist = size * 0.25;
      ctx.globalAlpha = glow * sparkles.opacity;
      ctx.beginPath();
      for (let point = 0; point < 8; point++) {
        const angle = (point / 8) * Math.PI * 2;
        const reach = point % 2 === 0 ? size : waist;
        ctx.lineTo(sparkle.x + Math.cos(angle) * reach, sparkle.y + Math.sin(angle) * reach);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
