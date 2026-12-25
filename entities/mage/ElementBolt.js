import { ShapePainter } from '../../render/ShapePainter.js';
import { Projectile } from '../Projectile.js';

const STEPS = 7;

export class ElementBolt extends Projectile {
  constructor({ x, y, angle, owner, settings, element }) {
    super({ x, y, angle, speed: settings.speed, radius: settings.radius, lifetime: settings.range / settings.speed, owner, hits: 'enemies', color: element.colors.mid });
    this.settings = settings;
    this.element = element;
    this.angle = angle;
    this.multiplier = element.bolt.multiplier;
  }

  onHit(world, target, { outcome }) {
    const { hitSparks, hitRing } = this.settings;
    world.effects.sparks(this.x, this.y, this.color, hitSparks);
    world.effects.ring(this.x, this.y, this.color, hitRing);
    if (outcome === 'hit') this.owner.onBoltHit(target, world);
    return false;
  }

  onExpire(world, blocked) {
    if (blocked) world.sound('mageStop', { at: this });
  }

  traceTail(ctx, length, half) {
    const { wobble, rate } = this.element.bolt;
    const side = (share) => Math.sin(this.age * rate - share * 5) * wobble * share;
    ctx.beginPath();
    for (let index = 0; index <= STEPS; index++) {
      const share = index / STEPS;
      ctx.lineTo(-share * length, side(share) - half * (1 - share) ** 0.8);
    }
    for (let index = STEPS; index >= 0; index--) {
      const share = index / STEPS;
      ctx.lineTo(-share * length, side(share) + half * (1 - share) ** 0.8);
    }
    ctx.closePath();
  }

  render(ctx) {
    const { colors, bolt } = this.element;
    const { radius, fadeDuration } = this.settings;
    const alpha = Math.min(1, (this.lifetime - this.age) / fadeDuration);
    if (alpha <= 0) return;
    const grown = Math.min(1, this.age / 0.06);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    const layers = [[colors.deep, 1.35, 1], [colors.mid, 0.95, 0.8], [colors.core, 0.5, 0.5]];
    layers.forEach(([color, wide, long]) => {
      ctx.fillStyle = color;
      this.traceTail(ctx, bolt.tail * long * grown, radius * wide * 0.8);
      ctx.fill();
    });
    ctx.rotate((bolt.turn ?? 0) + this.age * bolt.spin);
    ShapePainter.draw(ctx, [
      { shape: bolt.spin ? 'poly' : 'blob', points: bolt.head, fill: colors.mid, stroke: colors.deep, width: 2.2 },
      { shape: 'circle', r: 0.36, y: bolt.spin ? 0 : 0.18, fill: colors.core, stroke: null },
    ], bolt.size);
    ctx.restore();
  }
}
