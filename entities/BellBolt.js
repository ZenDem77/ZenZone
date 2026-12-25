import { Projectile } from './Projectile.js';

export class BellBolt extends Projectile {
  constructor({ x, y, angle, owner, color, settings }) {
    super({ x, y, angle, speed: settings.speed, radius: settings.radius, lifetime: settings.range / settings.speed, owner, hits: 'enemies', color });
    this.settings = settings;
    this.angle = angle;
    this.multiplier = settings.multiplier;
  }

  onHit(world, target, { outcome }, clock) {
    const { hitSparks, hitRing } = this.settings;
    world.effects.sparks(this.x, this.y, this.color, hitSparks);
    world.effects.ring(this.x, this.y, this.color, hitRing);
    this.owner.onBoltHit(target, outcome, clock, world);
    return false;
  }

  onExpire(world, blocked) {
    if (blocked) world.sound('bellStop', { at: this });
  }

  render(ctx) {
    const { core, waves, radius, fadeDuration } = this.settings;
    const alpha = Math.min(1, (this.lifetime - this.age) / fadeDuration);
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.lineCap = 'round';
    ctx.strokeStyle = this.color;
    const base = ctx.globalAlpha;
    for (let index = 0; index < waves.count; index++) {
      const behind = index * waves.gap * this.settings.speed * Math.min(1, this.age / (waves.gap * waves.count));
      ctx.globalAlpha = base * (1 - index / waves.count) * 0.9;
      ctx.lineWidth = waves.width * (1 - (index / waves.count) * 0.5);
      ctx.beginPath();
      ctx.arc(-behind - radius * 0.6, 0, radius * (1.5 + index * waves.grow), -waves.arc, waves.arc);
      ctx.stroke();
    }
    ctx.globalAlpha = base;
    ctx.fillStyle = core;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.95, radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
