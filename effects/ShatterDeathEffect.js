import { CONFIG } from '../data/config.js';

const TAU = Math.PI * 2;

export class ShatterDeathEffect {
  constructor(enemy) {
    this.x = enemy.x;
    this.y = enemy.y;
    this.radius = enemy.radius;
    this.sides = enemy.tier.sides;
    this.angle = enemy.angle;
    this.color = enemy.tier.color;
    this.age = 0;
    this.shards = this.createShards();
  }

  get settings() {
    return CONFIG.deathEffects.shatter;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  createShards() {
    const { split, throwDistance, spin, lift } = this.settings.shards;
    const corner = (index) => {
      const angle = this.angle + (index / this.sides) * TAU;
      return [Math.cos(angle) * this.radius, Math.sin(angle) * this.radius];
    };
    const mix = (a, b, share) => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
    const core = [(Math.random() - 0.5) * this.radius * 0.3, (Math.random() - 0.5) * this.radius * 0.3];
    const triangles = [];
    for (let index = 0; index < this.sides; index++) {
      const from = corner(index);
      const to = corner(index + 1);
      const cuts = [from, mix(from, to, split - 0.1 + Math.random() * 0.2), to];
      for (let cut = 0; cut < 2; cut++) {
        const inner = [mix(core, cuts[cut], 0.5), mix(core, cuts[cut + 1], 0.5)];
        triangles.push([core, inner[0], inner[1]], [inner[0], cuts[cut], cuts[cut + 1], inner[1]]);
      }
    }
    return triangles.map((points) => {
      const x = points.reduce((sum, point) => sum + point[0], 0) / points.length;
      const y = points.reduce((sum, point) => sum + point[1], 0) / points.length;
      return {
        x,
        y,
        points: points.map((point) => [point[0] - x, point[1] - y]),
        angle: Math.atan2(y, x) + (Math.random() - 0.5) * 0.5,
        distance: throwDistance.min + Math.random() * (throwDistance.max - throwDistance.min),
        spin: (Math.random() - 0.5) * spin,
        lift: lift * (0.5 + Math.random()),
        shade: Math.random(),
      };
    });
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { crack } = this.settings;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.lineJoin = 'round';
    if (this.age < crack.duration) this.renderCracking(ctx, this.age / crack.duration);
    else this.renderShards(ctx, this.age - crack.duration);
    ctx.restore();
  }

  shape(ctx, points) {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
  }

  renderCracking(ctx, progress) {
    const { crack, light } = this.settings;
    const step = Math.floor(progress * 2) / 2;
    ctx.translate(Math.sin(this.age * 90) * crack.shake * (0.4 + progress), 0);
    ctx.fillStyle = this.color;
    for (const shard of this.shards) {
      this.shape(ctx, shard.points.map(([x, y]) => [x + shard.x, y + shard.y]));
      ctx.fill();
    }
    ctx.strokeStyle = light;
    ctx.globalAlpha = 0.45 + step * 0.9;
    ctx.lineWidth = crack.width * (1 + progress);
    this.shards.filter((_, index) => index % 4 < 1 + step * 4).forEach((shard) => {
      this.shape(ctx, shard.points.map(([x, y]) => [x + shard.x, y + shard.y]));
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    this.shape(ctx, Array.from({ length: this.sides }, (_, index) => {
      const angle = this.angle + (index / this.sides) * TAU;
      return [Math.cos(angle) * this.radius, Math.sin(angle) * this.radius];
    }));
    ctx.strokeStyle = CONFIG.enemyView.outlineColor;
    ctx.lineWidth = CONFIG.enemyView.outlineWidth;
    ctx.stroke();
  }

  renderShards(ctx, time) {
    const { flash, flight, fade, light, duration, crack, outline } = this.settings;
    if (time < flash.duration) {
      const glow = 1 - time / flash.duration;
      ctx.globalAlpha = glow * flash.opacity;
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * (1 + (1 - glow) * flash.grow), 0, TAU);
      ctx.fill();
    }
    const progress = Math.min(1, time / flight);
    const out = 1 - (1 - progress) ** 3;
    const left = duration - crack.duration - time;
    ctx.globalAlpha = Math.max(0, Math.min(1, left / fade));
    for (const shard of this.shards) {
      const hop = shard.lift * 4 * progress * (1 - progress);
      ctx.save();
      ctx.translate(shard.x + Math.cos(shard.angle) * shard.distance * out, shard.y + Math.sin(shard.angle) * shard.distance * out * 0.75 - hop);
      ctx.rotate(shard.spin * out);
      this.shape(ctx, shard.points);
      ctx.fillStyle = this.color;
      ctx.fill();
      ctx.save();
      ctx.globalAlpha *= shard.shade * 0.4 + 0.6 * Math.max(0, 1 - progress * 1.4);
      ctx.fillStyle = light;
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = CONFIG.enemyView.outlineColor;
      ctx.lineWidth = outline;
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
