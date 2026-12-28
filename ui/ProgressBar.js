import { CONFIG } from '../data/config.js';

export class ProgressBar {
  constructor(centerX, y, width, height, color, low = null) {
    this.low = low;
    this.centerX = centerX;
    this.y = y;
    this.width = width;
    this.height = height;
    this.color = color;
    this.impactAge = Infinity;
    this.impactSettings = null;
    this.trailFrom = null;
    this.lastTrail = null;
    this.time = 0;
  }

  impact(previousFraction, settings) {
    this.trailFrom = Math.max(previousFraction, this.lastTrail ?? 0);
    this.impactSettings = settings;
    this.impactAge = 0;
  }

  update(realDt) {
    this.impactAge += realDt;
    this.time += realDt;
  }

  trailFraction(fraction) {
    const settings = this.impactSettings;
    if (!settings || this.trailFrom === null) return null;
    const drained = Math.max(0, this.impactAge - settings.trailHold) / settings.trailDrain;
    if (drained >= 1) return null;
    return this.trailFrom + (fraction - this.trailFrom) * drained;
  }

  shakeOffset() {
    const settings = this.impactSettings;
    if (!settings || this.impactAge >= settings.shakeDuration) return 0;
    return (Math.random() * 2 - 1) * settings.shake;
  }

  renderTrim(ctx, x, radius) {
    const { color, width, opacity } = CONFIG.theme.barTrim;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.roundRect(x - 3, this.y - 3, this.width + 6, this.height + 6, radius + 3);
    ctx.stroke();
    ctx.restore();
  }

  traceTo(ctx, x, share) {
    const { least } = CONFIG.theme.barFill;
    const filled = Math.max(least, this.width * Math.min(1, share));
    ctx.beginPath();
    ctx.roundRect(x - this.height, this.y, this.height + filled, this.height, this.height / 2);
  }

  fillTo(ctx, x, share, color) {
    if (share <= 0) return;
    ctx.fillStyle = color;
    this.traceTo(ctx, x, share);
    ctx.fill();
  }

  renderStripes(ctx, x, from, to, { stripe, gap, width, slant, speed }) {
    const lean = this.height * slant;
    const right = x + this.width * to;
    ctx.save();
    this.traceTo(ctx, x, to);
    ctx.clip();
    ctx.strokeStyle = stripe;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let at = right + lean - ((this.time * speed) % gap); at > x + this.width * from - this.height; at -= gap) {
      ctx.moveTo(at, this.y - 1);
      ctx.lineTo(at - lean, this.y + this.height + 1);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderFill(ctx, x, fraction, doomed) {
    const color = this.low && fraction <= this.low.below ? this.low.color : this.color;
    const kept = fraction - (doomed?.share ?? 0);
    if (doomed) {
      this.fillTo(ctx, x, fraction, doomed.color);
      this.renderStripes(ctx, x, kept, fraction, doomed);
      this.fillTo(ctx, x, Math.min(fraction, kept + doomed.edge / this.width), CONFIG.theme.healthBarBack);
    }
    this.fillTo(ctx, x, kept, color);
  }

  render(ctx, fraction, label, { doomed = null, section = null } = {}) {
    const { theme } = CONFIG;
    const x = this.centerX - this.width / 2 + this.shakeOffset();
    const radius = this.height / 2;
    ctx.fillStyle = theme.healthBarBack;
    ctx.beginPath();
    ctx.roundRect(x - 3, this.y - 3, this.width + 6, this.height + 6, radius + 3);
    ctx.fill();

    const trail = this.trailFraction(fraction);
    this.lastTrail = trail;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, this.y, this.width, this.height, radius);
    ctx.clip();
    if (trail !== null && trail > fraction) this.fillTo(ctx, x, trail, this.impactSettings.trailColor);
    this.renderFill(ctx, x, fraction, doomed);
    ctx.restore();
    section?.(x);

    const settings = this.impactSettings;
    if (settings && this.impactAge < settings.flashDuration) {
      ctx.save();
      ctx.globalAlpha = 1 - this.impactAge / settings.flashDuration;
      ctx.fillStyle = settings.flashColor;
      ctx.beginPath();
      ctx.roundRect(x, this.y, this.width, this.height, radius);
      ctx.fill();
      ctx.restore();
    }

    this.renderTrim(ctx, x, radius);
    ctx.fillStyle = theme.textInverse;
    ctx.strokeStyle = theme.healthBarBack;
    ctx.lineWidth = 3;
    ctx.font = `bold ${CONFIG.hud.healthBar.fontSize}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(label, this.centerX, this.y + this.height / 2 + 1);
    ctx.fillText(label, this.centerX, this.y + this.height / 2 + 1);
  }
}
