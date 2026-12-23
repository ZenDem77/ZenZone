import { GlowDisc } from '../../effects/GlowDisc.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ClassPassive } from './ClassPassive.js';

export class Bloodrage extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.wasFull = false;
  }

  get share() {
    const missing = 1 - this.player.hp / this.player.maxHp;
    return Math.max(0, Math.min(1, missing / (1 - this.settings.fullAt)));
  }

  damageDealt() {
    return 1 + this.settings.maxBonus * this.share;
  }

  update(clock, world) {
    const full = this.share >= 1;
    if (full && !this.wasFull) world.sound('rageRise');
    this.wasFull = full;
  }

  status() {
    const bonusPct = StatusSystem.percent(this.settings.maxBonus * this.share);
    return bonusPct > 0 ? { id: 'bloodrage', values: { bonusPct } } : null;
  }

  render(ctx, clock) {
    const { share } = this;
    if (share <= 0) return;
    const { glow, embers, color } = this.settings;
    const { x, y, radius } = this.player;
    const wave = 0.85 + 0.15 * Math.sin(clock * glow.pulse * Math.PI * 2);
    GlowDisc.render(ctx, x, y, glow.radius * (0.7 + 0.3 * share), color, glow.opacity * share * wave);
    const count = Math.round(embers.count * share);
    ctx.save();
    ctx.fillStyle = color;
    for (let index = 0; index < count; index++) {
      const life = (clock * embers.rate + index / embers.count) % 1;
      const side = Math.sin(index * 2.4 + Math.floor(clock * embers.rate + index / embers.count)) * embers.spread;
      ctx.globalAlpha = (1 - life) * share;
      ctx.beginPath();
      ctx.arc(x + side, y - radius * 0.4 - life * embers.rise, embers.size * (1 - life * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
