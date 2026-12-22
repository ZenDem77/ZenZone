import { SeededRandom } from '../render/SeededRandom.js';

export class BossShatter {
  constructor(boss, settings) {
    this.boss = boss;
    this.settings = settings;
    const random = new SeededRandom(settings.seed);
    this.cracks = this.createCracks(random.fork(1));
    this.shards = this.createShards(random.fork(2));
    this.embers = this.createEmbers(random.fork(3));
  }

  edgeRadius(angle) {
    const { sides, radius } = { sides: this.boss.tier.sides, radius: this.boss.radius };
    const sector = (Math.PI * 2) / sides;
    const offset = (((angle - this.boss.angle) % sector) + sector) % sector;
    return (radius * Math.cos(sector / 2)) / Math.cos(offset - sector / 2);
  }

  createCracks(random) {
    const { count, joints, angleJitter, bend } = this.settings.cracks;
    const step = (Math.PI * 2) / count;
    return Array.from({ length: count }, (_, index) => {
      const angle = (index + random.range(-angleJitter, angleJitter)) * step;
      const inner = joints.map((share) => {
        const turned = angle + random.range(-bend, bend) * step;
        const distance = this.edgeRadius(turned) * share;
        return { x: Math.cos(turned) * distance, y: Math.sin(turned) * distance };
      });
      const edge = this.edgeRadius(angle);
      return { angle, points: [{ x: 0, y: 0 }, ...inner, { x: Math.cos(angle) * edge, y: Math.sin(angle) * edge }] };
    });
  }

  cornersBetween(from, to) {
    const { tier, angle, radius } = this.boss;
    const sector = (Math.PI * 2) / tier.sides;
    const corners = [];
    for (let i = Math.ceil((from - angle) / sector); angle + i * sector < to; i++) {
      const corner = angle + i * sector;
      corners.push({ x: Math.cos(corner) * radius, y: Math.sin(corner) * radius });
    }
    return corners;
  }

  createShards(random) {
    const { spread, turn } = this.settings.shards;
    const shards = [];
    this.cracks.forEach((crack, index) => {
      const next = this.cracks[(index + 1) % this.cracks.length];
      const end = next.angle + (index === this.cracks.length - 1 ? Math.PI * 2 : 0);
      const inner = [crack.points[0], crack.points[1], next.points[1]];
      const outer = [...crack.points.slice(1), ...this.cornersBetween(crack.angle, end), ...next.points.slice(1).reverse()];
      for (const outline of [inner, outer]) {
        const center = {
          x: outline.reduce((sum, point) => sum + point.x, 0) / outline.length,
          y: outline.reduce((sum, point) => sum + point.y, 0) / outline.length,
        };
        shards.push({
          angle: Math.atan2(center.y, center.x),
          distance: Math.hypot(center.x, center.y),
          points: outline.map((point) => ({ x: point.x - center.x, y: point.y - center.y })),
          spread: random.range(spread.min, spread.max),
          turn: random.range(-turn, turn),
          delay: random.next(),
        });
      }
    });
    return shards;
  }

  createEmbers(random) {
    const { count, spread, rise, size } = this.settings.embers;
    return Array.from({ length: count }, () => ({
      x: random.range(-spread, spread),
      y: random.range(-spread, spread),
      rise: random.range(rise.min, rise.max),
      size: random.range(size.min, size.max),
    }));
  }

  trace(ctx, points) {
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
  }

  renderBody(ctx, progress, time) {
    const { boss } = this;
    const { tremble, outlineWidth } = this.settings;
    const offset = Math.sin(time * tremble.speed) * tremble.distance * progress;
    ctx.save();
    ctx.translate(boss.x + offset, boss.y);
    ctx.fillStyle = boss.tier.color;
    ctx.strokeStyle = boss.outlineColor;
    ctx.lineWidth = outlineWidth;
    this.trace(ctx, this.cornersBetween(boss.angle, boss.angle + Math.PI * 2 - 1e-6));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (progress > 0) this.renderCracks(ctx, progress);
    ctx.restore();
  }

  renderShade(ctx, color, opacity) {
    const { boss } = this;
    if (opacity <= 0) return;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = color;
    this.trace(ctx, this.cornersBetween(boss.angle, boss.angle + Math.PI * 2 - 1e-6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderCracks(ctx, progress) {
    const { glow, core, stagger } = this.settings.cracks;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.cracks.forEach((crack, index) => {
      const delay = (index * this.settings.cracks.order) % this.cracks.length / this.cracks.length * stagger;
      const grown = Math.min(1, Math.max(0, (progress - delay) / (1 - stagger)));
      if (grown <= 0) return;
      const points = this.partOf(crack.points, grown);
      for (const line of [glow, core]) {
        ctx.save();
        ctx.strokeStyle = line.color;
        ctx.lineWidth = line.width * (line.from + (1 - line.from) * progress);
        ctx.shadowColor = glow.color;
        ctx.shadowBlur = line.blur * progress;
        this.trace(ctx, points);
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  partOf(points, share) {
    const reach = share * (points.length - 1);
    const whole = Math.floor(reach);
    const part = points.slice(0, whole + 1);
    if (whole < points.length - 1) {
      const from = points[whole];
      const to = points[whole + 1];
      part.push({ x: from.x + (to.x - from.x) * (reach - whole), y: from.y + (to.y - from.y) * (reach - whole) });
    }
    return part;
  }

  renderShards(ctx, open, age, pullOf) {
    const { boss } = this;
    const { drift, swirl, endScale, outlineWidth, edgeColor } = this.settings.shards;
    for (const shard of this.shards) {
      const pull = pullOf(shard);
      if (pull >= 1) continue;
      const distance = (shard.distance + shard.spread * open + drift * age) * (1 - pull);
      const angle = shard.angle - swirl * Math.PI * 2 * pull;
      const scale = 1 - (1 - endScale) * pull;
      ctx.save();
      ctx.translate(boss.x + Math.cos(angle) * distance, boss.y + Math.sin(angle) * distance);
      ctx.rotate(shard.turn * open - swirl * Math.PI * 2 * pull);
      ctx.scale(scale, scale);
      ctx.fillStyle = boss.tier.color;
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = outlineWidth;
      ctx.lineJoin = 'round';
      this.trace(ctx, shard.points);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  renderEmbers(ctx, age) {
    const { duration, color } = this.settings.embers;
    if (age < 0 || age >= duration) return;
    const progress = age / duration;
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 1 - progress;
    for (const ember of this.embers) {
      ctx.beginPath();
      ctx.arc(this.boss.x + ember.x, this.boss.y + ember.y - ember.rise * progress, ember.size * (1 - progress / 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
