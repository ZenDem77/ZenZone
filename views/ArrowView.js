import { CONFIG } from '../data/config.js';

export class ArrowView {
  constructor(arrow) {
    this.arrow = arrow;
  }

  get opacity() {
    if (this.arrow.heavy) return 1;
    return Math.min(1, Math.max(0, (this.arrow.lifetime - this.arrow.age) / this.arrow.settings.fadeDuration));
  }

  get trail() {
    if (!this.arrow.heavy) {
      const { trailSegments, trailDuration, trailWidth } = this.arrow.settings;
      return { segments: trailSegments, duration: trailDuration, width: trailWidth, color: this.arrow.color };
    }
    const { trail } = this.arrow.heavySettings.arrow;
    return { ...trail, width: trail.width * this.arrow.strength, color: CONFIG.heavyAttack.color };
  }

  render(ctx) {
    const alpha = this.opacity;
    if (alpha <= 0) return;
    this.renderTrail(ctx, alpha);
    const shape = this.arrow.heavy ? this.heavyShape() : { along: 1, across: 1 };
    ArrowView.drawShape(ctx, this.arrow.x, this.arrow.y, this.arrow.angle, this.arrow.color, alpha, this.arrow.scale, shape.along, shape.across);
  }

  heavyShape() {
    const { stretch, piercePop } = this.arrow.heavySettings.arrow;
    let along = 1;
    if (this.arrow.age < stretch.settleTime) {
      const omega = 2 * Math.PI * stretch.frequency;
      const damped = omega * Math.sqrt(1 - stretch.damping ** 2);
      along += stretch.amount * this.arrow.strength * Math.exp(-stretch.damping * omega * this.arrow.age) * Math.cos(damped * this.arrow.age);
    }
    let pop = 1;
    if (this.arrow.popAt !== null && this.arrow.age - this.arrow.popAt < piercePop.duration) {
      const progress = (this.arrow.age - this.arrow.popAt) / piercePop.duration;
      const overshoot = 1.70158;
      const eased = 1 + (overshoot + 1) * (progress - 1) ** 3 + overshoot * (progress - 1) ** 2;
      pop = piercePop.scale + (1 - piercePop.scale) * eased;
    }
    return { along: along * pop, across: pop };
  }

  renderTrail(ctx, alpha) {
    const { segments, duration, width, color, colorTo } = this.trail;
    const step = duration / segments;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let i = 0; i < segments; i++) {
      if (colorTo) ctx.strokeStyle = ArrowView.mixColor(color, colorTo, i / Math.max(1, segments - 1));
      const from = this.arrow.pointAt(Math.max(0, this.arrow.age - i * step));
      const to = this.arrow.pointAt(Math.max(0, this.arrow.age - (i + 1) * step));
      const strength = 1 - i / segments;
      ctx.globalAlpha = alpha * strength * 0.6;
      ctx.lineWidth = width * strength;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  static mixColor(from, to, amount) {
    const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const a = parse(from);
    const b = parse(to);
    const mixed = a.map((value, i) => Math.round(value + (b[i] - value) * amount));
    return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
  }

  static drawShape(ctx, x, y, angle, fletchColor, alpha = 1, scale = 1, along = 1, across = 1) {
    const { shaftLength, shaftWidth, headLength, headWidth, fletchLength, fletchWidth, shaftColor, headColor } = CONFIG.classAttacks.ranged.arrow;
    const headBase = -headLength / 2;
    const tail = headBase - shaftLength;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale * along, scale * across);
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 1.5 / scale;

    ctx.fillStyle = fletchColor;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(tail + fletchLength, side * shaftWidth / 2);
      ctx.lineTo(tail, side * (shaftWidth / 2 + fletchWidth));
      ctx.lineTo(tail, side * shaftWidth / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = shaftColor;
    ctx.fillRect(tail, -shaftWidth / 2, shaftLength, shaftWidth);

    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.moveTo(headLength / 2, 0);
    ctx.lineTo(headBase, headWidth / 2);
    ctx.lineTo(headBase, -headWidth / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
