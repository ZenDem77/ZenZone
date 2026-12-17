import { CONFIG } from '../data/config.js';

export class PuddleDeathEffect {
  constructor(enemy, size) {
    this.x = enemy.x;
    this.y = enemy.y;
    this.radius = enemy.radius;
    this.sides = enemy.tier.sides;
    this.angle = enemy.angle;
    this.color = enemy.tier.color;
    this.puddleRadius = enemy.radius * size.radiusScale;
    this.age = 0;
    this.droplets = this.createDroplets(size.droplets);
  }

  get settings() {
    return CONFIG.deathEffects.puddle;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  createDroplets(count) {
    const settings = this.settings.droplets;
    const random = (min, max) => min + Math.random() * (max - min);
    return Array.from({ length: count }, (_, index) => ({
      launchAt: settings.start + (index / count) * settings.spread,
      angle: Math.random() * Math.PI * 2,
      distance: random(settings.minDistance, settings.maxDistance),
      size: random(settings.minSize, settings.maxSize),
    }));
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { collapse } = this.settings;
    ctx.save();
    if (this.age < collapse.end) this.renderCollapse(ctx, this.age / collapse.end);
    else this.renderPuddle(ctx);
    this.renderRipples(ctx);
    this.renderDroplets(ctx);
    ctx.restore();
  }

  renderCollapse(ctx, progress) {
    const { collapse, color, circleSegments } = this.settings;
    const bounce = this.easeOutBounce(progress);
    const width = 1 + (collapse.width - 1) * bounce;
    const height = 1 + (collapse.height - 1) * bounce;
    ctx.fillStyle = this.mixColor(this.color, color, progress);
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < circleSegments; i++) {
      const theta = this.angle + (i / circleSegments) * Math.PI * 2;
      const distance = this.polygonRadius(theta) + (this.radius - this.polygonRadius(theta)) * progress;
      const px = this.x + Math.cos(theta) * distance * width;
      const py = this.y + Math.sin(theta) * distance * height;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  renderPuddle(ctx) {
    const { collapse, settle, holdEnd, duration, color } = this.settings;
    const startWidth = this.radius * collapse.width;
    const startHeight = this.radius * collapse.height;
    const endHeight = this.puddleRadius * settle.heightRatio;
    let width = this.puddleRadius;
    let height = endHeight;
    let opacity = settle.opacity;
    if (this.age < settle.end) {
      const amount = (this.age - collapse.end) / (settle.end - collapse.end);
      width = startWidth + (this.puddleRadius - startWidth) * amount;
      height = startHeight + (endHeight - startHeight) * amount;
      opacity = 1 + (settle.opacity - 1) * amount;
    } else if (this.age > holdEnd) {
      const remaining = Math.max(0, 1 - (this.age - holdEnd) / (duration - holdEnd));
      width *= remaining;
      height *= remaining;
      opacity *= remaining;
    }
    if (width <= 0 || height <= 0) return;
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, width, height, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  renderRipples(ctx) {
    const { ripples, settle, color } = this.settings;
    ctx.strokeStyle = color;
    ctx.lineWidth = ripples.lineWidth;
    ripples.starts.forEach((start) => {
      const progress = (this.age - start) / ripples.duration;
      if (progress <= 0 || progress >= 1) return;
      ctx.globalAlpha = ripples.opacity * (1 - progress);
      ctx.beginPath();
      ctx.ellipse(this.x, this.y, this.puddleRadius * progress, this.puddleRadius * settle.heightRatio * progress, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  renderDroplets(ctx) {
    const settings = this.settings.droplets;
    ctx.fillStyle = this.settings.color;
    this.droplets.forEach((droplet) => {
      const elapsed = this.age - droplet.launchAt;
      if (elapsed < 0 || elapsed > settings.flight + settings.fade) return;
      const progress = Math.min(1, elapsed / settings.flight);
      const fade = elapsed > settings.flight ? 1 - (elapsed - settings.flight) / settings.fade : 1;
      const x = this.x + Math.cos(droplet.angle) * droplet.distance * progress;
      const ground = this.y + Math.sin(droplet.angle) * droplet.distance * progress * this.settings.settle.heightRatio;
      ctx.globalAlpha = Math.max(0, fade);
      ctx.beginPath();
      ctx.arc(x, ground - this.lift(progress, settings), droplet.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  lift(progress, settings) {
    const arcEnd = 1 - settings.bounceShare;
    if (progress < arcEnd) {
      const t = progress / arcEnd;
      return settings.height * 4 * t * (1 - t);
    }
    const t = (progress - arcEnd) / settings.bounceShare;
    return settings.height * settings.bounceHeight * 4 * t * (1 - t);
  }

  polygonRadius(theta) {
    const sector = (Math.PI * 2) / this.sides;
    const local = ((theta - this.angle) % sector + sector) % sector;
    return (this.radius * Math.cos(sector / 2)) / Math.cos(local - sector / 2);
  }

  mixColor(from, to, amount) {
    const parse = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
    const a = parse(from);
    const b = parse(to);
    const mixed = a.map((value, index) => Math.round(value + (b[index] - value) * amount));
    return `rgb(${mixed.join(',')})`;
  }

  easeOutBounce(t) {
    const n = 7.5625;
    const d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  }
}
