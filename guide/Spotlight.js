import { CONFIG } from '../data/config.js';
import { HintArrow } from '../tutorial/HintArrow.js';
import { GuideTarget } from './GuideTarget.js';
import { GuideEasing } from './GuideEasing.js';

export class Spotlight {
  constructor() {
    this.layer = null;
    this.hide();
  }

  get settings() {
    return CONFIG.guide;
  }

  get visible() {
    return this.dimAlpha() > 0;
  }

  static arrowPointsUp(shape) {
    const box = GuideTarget.bounds(shape, CONFIG.guide.spotlight.padding);
    return box.top < CONFIG.guide.arrow.extent + CONFIG.guide.card.margin;
  }

  static obstacle(shape) {
    const { padding } = CONFIG.guide.spotlight;
    const { extent } = CONFIG.guide.arrow;
    const box = GuideTarget.bounds(shape, padding);
    if (Spotlight.arrowPointsUp(shape)) return { ...box, bottom: box.bottom + extent };
    return { ...box, top: box.top - extent };
  }

  hide() {
    this.shape = null;
    this.from = null;
    this.to = null;
    this.moveAge = 0;
    this.moveDuration = 1;
    this.dimAge = 0;
    this.fading = false;
    this.fadeFrom = 0;
  }

  targetFrame(shape, fallback) {
    const { padding, cornerRadius } = this.settings.spotlight;
    if (shape) return GuideTarget.frame(shape, padding, cornerRadius);
    const { width, height } = CONFIG.canvas;
    return GuideTarget.fullFrame(fallback?.x ?? width / 2, fallback?.y ?? height / 2, width, height);
  }

  open(shape) {
    const { width, height } = CONFIG.canvas;
    this.hide();
    this.shape = shape;
    this.to = this.targetFrame(shape);
    this.from = GuideTarget.fullFrame(this.to.x, this.to.y, width, height);
    this.moveDuration = this.settings.spotlight.close;
  }

  moveTo(shape) {
    const current = this.currentFrame();
    this.shape = shape;
    this.to = this.targetFrame(shape, current);
    this.from = current;
    this.moveAge = 0;
    this.moveDuration = this.settings.spotlight.glide;
  }

  close() {
    if (this.fading) return;
    this.fadeFrom = this.dimAlpha();
    this.fading = true;
    this.dimAge = 0;
  }

  update(realDt) {
    this.dimAge += realDt;
    this.moveAge += realDt;
    if (this.fading && this.dimAge >= this.settings.dim.fadeOut) this.hide();
  }

  moveProgress() {
    return GuideEasing.out(this.moveAge / this.moveDuration);
  }

  currentFrame() {
    if (!this.to) return null;
    return GuideTarget.blendFrames(this.from, this.to, this.moveProgress());
  }

  dimAlpha() {
    const { fadeIn, fadeOut } = this.settings.dim;
    if (this.fading) return this.fadeFrom * (1 - GuideEasing.clamp(this.dimAge / fadeOut));
    if (!this.to) return 0;
    return GuideEasing.clamp(this.dimAge / fadeIn);
  }

  canvas() {
    if (this.layer) return this.layer;
    this.layer = document.createElement('canvas');
    this.layer.width = CONFIG.canvas.width;
    this.layer.height = CONFIG.canvas.height;
    return this.layer;
  }

  render(ctx, time) {
    const alpha = this.dimAlpha();
    if (alpha <= 0) return;
    const { dim, spotlight } = this.settings;
    const { width, height } = CONFIG.canvas;
    const frame = this.currentFrame();
    const layer = this.canvas();
    const lctx = layer.getContext('2d');
    lctx.save();
    lctx.clearRect(0, 0, width, height);
    lctx.globalAlpha = dim.opacity;
    lctx.fillStyle = dim.color;
    lctx.fillRect(0, 0, width, height);
    lctx.globalAlpha = 1;
    lctx.globalCompositeOperation = 'destination-out';
    lctx.shadowColor = '#000000';
    lctx.shadowBlur = spotlight.feather;
    lctx.shadowOffsetX = width * 4;
    lctx.fillStyle = '#000000';
    GuideTarget.traceFrame(lctx, frame, -width * 4);
    lctx.fill();
    lctx.restore();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
    if (this.shape) this.renderHighlight(ctx, frame, alpha * this.moveProgress() ** 2, time);
  }

  renderHighlight(ctx, frame, alpha, time) {
    const { outline } = this.settings.spotlight;
    const wave = 0.5 + 0.5 * Math.cos(Math.PI * 2 * outline.pulse.frequency * time);
    ctx.save();
    ctx.globalAlpha = alpha * outline.opacity * GuideEasing.lerp(outline.pulse.min, 1, wave);
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    GuideTarget.traceFrame(ctx, frame);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    const pointsUp = Spotlight.arrowPointsUp(this.shape);
    HintArrow.render(ctx, frame.x, pointsUp ? frame.y + frame.height / 2 : frame.y - frame.height / 2, time, pointsUp);
    ctx.restore();
  }
}
