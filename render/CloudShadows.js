import { CONFIG } from '../data/config.js';

export class CloudShadows {
  constructor(map, random) {
    this.map = map;
    const { clouds, referenceArea } = this.settings;
    const scale = (map.width * map.height) / referenceArea;
    const count = Math.max(1, Math.round(clouds.count * scale));
    this.clouds = Array.from({ length: count }, () => ({
      x: random.range(0, map.width),
      y: random.range(0, map.height),
      radius: random.range(clouds.minRadius, clouds.maxRadius),
    }));
  }

  get settings() {
    return CONFIG.mapVisuals;
  }

  wrap(value, min, max) {
    const span = max - min;
    return ((((value - min) % span) + span) % span) + min;
  }

  render(ctx, view, time) {
    const { clouds } = this.settings;
    const travel = clouds.speed * time;
    const shiftX = Math.cos(clouds.direction) * travel;
    const shiftY = Math.sin(clouds.direction) * travel;
    ctx.save();
    ctx.globalAlpha = clouds.opacity;
    for (const cloud of this.clouds) {
      const { radius } = cloud;
      const x = this.wrap(cloud.x + shiftX, -radius, this.map.width + radius);
      const y = this.wrap(cloud.y + shiftY, -radius, this.map.height + radius);
      if (x + radius < view.left || x - radius > view.right || y + radius < view.top || y - radius > view.bottom) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, clouds.stretch);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      gradient.addColorStop(0, clouds.color);
      gradient.addColorStop(0.55, clouds.color);
      gradient.addColorStop(1, `${clouds.color}00`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
