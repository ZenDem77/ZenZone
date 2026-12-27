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
  }

  impact(previousFraction, settings) {
    this.trailFrom = Math.max(previousFraction, this.lastTrail ?? 0);
    this.impactSettings = settings;
    this.impactAge = 0;
  }

  update(realDt) {
    this.impactAge += realDt;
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

  render(ctx, fraction, label, renderSection = null) {
    const { theme } = CONFIG;
    const x = this.centerX - this.width / 2 + this.shakeOffset();
    const radius = this.height / 2;
    ctx.fillStyle = theme.healthBarBack;
    ctx.beginPath();
    ctx.roundRect(x - 3, this.y - 3, this.width + 6, this.height + 6, radius + 3);
    ctx.fill();

    const trail = this.trailFraction(fraction);
    this.lastTrail = trail;
    if (trail !== null && trail > fraction) {
      ctx.fillStyle = this.impactSettings.trailColor;
      ctx.beginPath();
      ctx.roundRect(x, this.y, Math.max(this.height, this.width * Math.min(1, trail)), this.height, radius);
      ctx.fill();
    }

    const filled = this.width * Math.min(1, Math.max(0, fraction));
    if (filled > 0) {
      ctx.fillStyle = this.low && fraction <= this.low.below ? this.low.color : this.color;
      ctx.beginPath();
      ctx.roundRect(x, this.y, Math.max(this.height, filled), this.height, radius);
      ctx.fill();
    }
    renderSection?.();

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
