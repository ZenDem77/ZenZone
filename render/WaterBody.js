import { CONFIG } from '../data/config.js';

export class WaterBody {
  constructor(pond, random, createCanvas) {
    this.pond = pond;
    this.createCanvas = createCanvas;
    this.sparkles = this.createSparkles(random.fork(1));
    this.lilyPads = this.createLilyPads(random.fork(2));
    this.reeds = this.createReeds(random.fork(3));
    this.ripplePhase = random.next();
    this.image = null;
  }

  get settings() {
    return CONFIG.water;
  }

  innerPoint(random, area) {
    const angle = random.next() * Math.PI * 2;
    const distance = Math.sqrt(random.next()) * (this.pond.minRadius - this.settings.shallowWidth) * area;
    return { x: this.pond.x + Math.cos(angle) * distance, y: this.pond.y + Math.sin(angle) * distance };
  }

  createSparkles(random) {
    const { sparkles } = this.settings;
    return Array.from({ length: sparkles.count }, () => ({
      ...this.innerPoint(random, sparkles.area),
      frequency: random.range(sparkles.minFrequency, sparkles.maxFrequency),
      phase: random.next() * Math.PI * 2,
    }));
  }

  createLilyPads(random) {
    const { lilyPads } = this.settings;
    return Array.from({ length: lilyPads.count }, () => ({
      ...this.innerPoint(random, lilyPads.area),
      rotation: random.next() * Math.PI * 2,
    }));
  }

  createReeds(random) {
    const { reeds } = this.settings;
    const start = random.next() * Math.PI * 2;
    return Array.from({ length: reeds.count }, (_, index) => {
      const angle = start + (index / reeds.count) * Math.PI * 2 + random.range(-0.25, 0.25);
      const radius = this.pond.radiusAt(angle) + this.pond.shoreWidth * 0.3;
      return {
        x: this.pond.x + Math.cos(angle) * radius,
        y: this.pond.y + Math.sin(angle) * radius,
        stalks: Array.from({ length: random.int(reeds.minStalks, reeds.maxStalks) }, (_, stalk) => ({
          offset: (stalk - 1) * reeds.spread + random.range(-1, 1),
          lean: random.range(-reeds.lean, reeds.lean),
          height: random.range(reeds.minHeight, reeds.maxHeight),
        })),
      };
    });
  }

  buildImage() {
    const { canvasPadding } = this.settings;
    const size = (this.pond.extent + canvasPadding) * 2;
    const canvas = this.createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    ctx.translate(size / 2 - this.pond.x, size / 2 - this.pond.y);
    this.paintStatic(ctx);
    return { canvas, size };
  }

  path(ctx, offset) {
    ctx.beginPath();
    this.pond.outline(offset).forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
  }

  paintStatic(ctx) {
    const { colors, shallowWidth } = this.settings;
    const { pond } = this;
    ctx.lineJoin = 'round';
    ctx.fillStyle = colors.sand;
    this.path(ctx, pond.shoreWidth);
    ctx.fill();
    ctx.strokeStyle = colors.sandEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = colors.shallow;
    this.path(ctx, 0);
    ctx.fill();
    const gradient = ctx.createRadialGradient(pond.x, pond.y, 0, pond.x, pond.y, Math.max(1, pond.maxRadius - shallowWidth));
    gradient.addColorStop(0, colors.deepCenter);
    gradient.addColorStop(1, colors.deepEdge);
    ctx.fillStyle = gradient;
    this.path(ctx, -shallowWidth);
    ctx.fill();
    this.paintLilyPads(ctx);
    this.paintReeds(ctx);
  }

  paintLilyPads(ctx) {
    const { lilyPads } = this.settings;
    const notch = (lilyPads.notchDegrees * Math.PI) / 360;
    ctx.fillStyle = lilyPads.color;
    ctx.strokeStyle = lilyPads.outline;
    ctx.lineWidth = lilyPads.outlineWidth;
    for (const pad of this.lilyPads) {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.rotation);
      ctx.scale(1, lilyPads.height / lilyPads.width);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, lilyPads.width / 2, notch, Math.PI * 2 - notch);
      ctx.closePath();
      ctx.restore();
      ctx.fill();
      ctx.stroke();
    }
  }

  paintReeds(ctx) {
    const { reeds } = this.settings;
    ctx.lineCap = 'round';
    for (const reed of this.reeds) {
      for (const stalk of reed.stalks) {
        const baseX = reed.x + stalk.offset;
        const tipX = baseX + Math.sin(stalk.lean) * stalk.height;
        const tipY = reed.y - Math.cos(stalk.lean) * stalk.height;
        ctx.strokeStyle = reeds.color;
        ctx.lineWidth = reeds.lineWidth;
        ctx.beginPath();
        ctx.moveTo(baseX, reed.y);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.fillStyle = reeds.tipColor;
        ctx.beginPath();
        ctx.ellipse(tipX, tipY + reeds.tipLength * 0.3, reeds.tipWidth / 2, reeds.tipLength / 2, stalk.lean, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  visible(view) {
    const reach = this.pond.extent + this.settings.canvasPadding;
    return this.pond.x + reach > view.left && this.pond.x - reach < view.right
      && this.pond.y + reach > view.top && this.pond.y - reach < view.bottom;
  }

  render(ctx, view, time) {
    if (!this.visible(view)) return;
    this.image ??= this.buildImage();
    const { canvas, size } = this.image;
    ctx.drawImage(canvas, this.pond.x - size / 2, this.pond.y - size / 2);
    this.renderRipples(ctx, time);
    this.renderSparkles(ctx, time);
  }

  renderRipples(ctx, time) {
    const { ripples, shallowWidth } = this.settings;
    const limit = this.pond.minRadius - shallowWidth;
    ctx.save();
    ctx.strokeStyle = ripples.color;
    ctx.lineWidth = ripples.lineWidth;
    for (let index = 0; index < ripples.count; index++) {
      const progress = (time / ripples.period + this.ripplePhase + index / ripples.count) % 1;
      const radius = limit * (ripples.startRadius + (ripples.endRadius - ripples.startRadius) * progress);
      ctx.globalAlpha = ripples.opacity * Math.sin(Math.PI * progress);
      ctx.beginPath();
      ctx.arc(this.pond.x, this.pond.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderSparkles(ctx, time) {
    const { sparkles } = this.settings;
    ctx.save();
    ctx.fillStyle = sparkles.color;
    for (const sparkle of this.sparkles) {
      const glow = Math.sin(Math.PI * 2 * sparkle.frequency * time + sparkle.phase);
      if (glow <= 0) continue;
      const size = sparkles.size * glow;
      const waist = size * 0.25;
      ctx.globalAlpha = glow;
      ctx.beginPath();
      ctx.moveTo(sparkle.x, sparkle.y - size);
      ctx.lineTo(sparkle.x + waist, sparkle.y - waist);
      ctx.lineTo(sparkle.x + size, sparkle.y);
      ctx.lineTo(sparkle.x + waist, sparkle.y + waist);
      ctx.lineTo(sparkle.x, sparkle.y + size);
      ctx.lineTo(sparkle.x - waist, sparkle.y + waist);
      ctx.lineTo(sparkle.x - size, sparkle.y);
      ctx.lineTo(sparkle.x - waist, sparkle.y - waist);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
