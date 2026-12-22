import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';

export class GoldImpactEffect {
  constructor(x, y, radius, color) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.color = color;
    this.age = 0;
    this.cracks = this.createCracks();
    this.scrape = [{ x, y }];
  }

  get settings() {
    return CONFIG.feel.goldImpact;
  }

  get lifetime() {
    const { flash, cracks, crater, scrape } = this.settings;
    return Math.max(flash.duration, cracks.duration, crater.duration, scrape.duration);
  }

  get alive() {
    return this.age < this.lifetime;
  }

  createCracks() {
    const { count, minLength, maxLength, segments, jitterDegrees } = this.settings.cracks;
    const jitter = (jitterDegrees * Math.PI) / 180;
    return Array.from({ length: count }, () => {
      const heading = Math.random() * Math.PI * 2;
      const length = minLength + Math.random() * (maxLength - minLength);
      const points = [{ x: this.x, y: this.y }];
      for (let i = 1; i <= segments; i++) {
        const angle = heading + (Math.random() * 2 - 1) * jitter;
        const previous = points[points.length - 1];
        const step = length / segments;
        points.push({ x: previous.x + Math.cos(angle) * step, y: previous.y + Math.sin(angle) * step });
      }
      return points;
    });
  }

  addScrapePoint(x, y) {
    this.scrape.push({ x, y });
  }

  update(realDt) {
    this.age += realDt;
  }

  fade(duration) {
    return Math.max(0, 1 - this.age / duration);
  }

  render(ctx) {
    const { crater, cracks, scrape } = this.settings;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.globalAlpha = crater.opacity * this.fade(crater.duration);
    ctx.strokeStyle = crater.color;
    ctx.lineWidth = crater.lineWidth;
    ctx.beginPath();
    ctx.arc(this.x, this.y, crater.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = this.fade(cracks.duration);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = cracks.width;
    for (const points of this.cracks) {
      ctx.beginPath();
      points.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
      ctx.stroke();
    }

    if (this.scrape.length > 1) {
      ctx.globalAlpha = scrape.opacity * this.fade(scrape.duration);
      ctx.lineWidth = scrape.width;
      ctx.beginPath();
      this.scrape.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
      ctx.stroke();
    }
    ctx.restore();
  }

  renderOver(ctx) {
    const { flash } = this.settings;
    const strength = Comfort.flash(this.fade(flash.duration));
    if (strength <= 0) return;
    const radius = this.radius + flash.radiusPadding;
    const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, radius);
    gradient.addColorStop(0, flash.color);
    gradient.addColorStop(1, this.color);
    ctx.save();
    ctx.globalAlpha = strength;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
