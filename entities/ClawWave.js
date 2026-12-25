import { CONFIG } from '../data/config.js';
import { Projectile } from './Projectile.js';

export class ClawWave extends Projectile {
  constructor({ x, y, angle, owner, color, settings, flip }) {
    super({ x, y, angle, speed: settings.speed, radius: settings.radius, lifetime: settings.range / settings.speed, owner, hits: 'enemies', color });
    this.settings = settings;
    this.angle = angle;
    this.flip = flip;
    this.multiplier = settings.multiplier;
  }

  onHit(world, target, { outcome }, clock) {
    world.effects.sparks(target.x, target.y, this.color, this.settings.sparks);
    this.owner.onBoltHit(target, outcome, clock, world);
    return true;
  }

  onExpire() {}

  render(ctx) {
    const { claws, core, radius, open } = this.settings;
    const share = this.age / this.lifetime;
    const grow = Math.min(1, this.age / open);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.scale(1, this.flip);
    ctx.globalAlpha *= Math.min(1, (1 - share) * 3);
    for (let index = 0; index < claws.count; index++) {
      const side = index - (claws.count - 1) / 2;
      ctx.save();
      ctx.translate(-Math.abs(side) * claws.stagger, side * claws.gap);
      ctx.rotate(claws.lean + side * claws.fan);
      for (const [color, scale] of [[CONFIG.player.outlineColor, 1.5], [this.color, 1], [core, 0.45]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(radius * 0.95 * grow, radius * 0.2);
        ctx.quadraticCurveTo(0, -claws.width * scale, -claws.length * grow, 0);
        ctx.quadraticCurveTo(0, claws.width * scale * 0.55, radius * 0.95 * grow, radius * 0.2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
