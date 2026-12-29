import { CONFIG } from '../../data/config.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { ShapePainter } from '../../render/ShapePainter.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { Ultimate } from './Ultimate.js';
import { WholeNumber } from '../../systems/WholeNumber.js';

export class LastDawn extends Ultimate {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.shield = 0;
    this.maxShield = 0;
    this.shieldUntil = -Infinity;
  }

  empower(clock) {
    this.maxShield = this.player.maxHp * this.settings.shieldShare;
    this.shield = this.maxShield;
    this.shieldUntil = clock + this.settings.duration;
  }

  absorb(amount, clock, world) {
    if (this.shield <= 0 || clock >= this.shieldUntil) return amount;
    const absorbed = Math.min(this.shield, amount);
    this.shield -= absorbed;
    world?.sound('aegisHit');
    return amount - absorbed;
  }

  update(dt, clock) {
    if (this.shield > 0 && clock >= this.shieldUntil - CONFIG.loop.timeEpsilon) this.reset();
  }

  saveBuff(clock) {
    return { left: Math.max(0, this.shieldUntil - clock), shield: this.shield };
  }

  restoreBuff({ left, shield }, clock) {
    if (left <= 0 || shield <= 0) return;
    this.empower(clock);
    this.shield = Math.min(shield, this.maxShield);
    this.shieldUntil = clock + Math.min(left, this.settings.duration);
  }

  status(clock) {
    if (this.shield <= 0) return null;
    return StatusSystem.timed('lastDawn', this.shieldUntil, this.settings.duration, clock, { shield: WholeNumber.text(this.shield) });
  }

  render(ctx, clock) {
    if (this.shield <= 0) return;
    const { shieldView, colors } = this.settings;
    const { x, y, radius } = this.player;
    const left = this.shield / this.maxShield;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = shieldView.minOpacity + (1 - shieldView.minOpacity) * left;
    GlowDisc.render(ctx, 0, 0, radius * shieldView.glow, colors.mid, shieldView.glowOpacity);
    ShapePainter.draw(ctx, shieldView.parts, radius, clock);
    ctx.restore();
  }
}
