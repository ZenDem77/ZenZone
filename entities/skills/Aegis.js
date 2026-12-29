import { CONFIG } from '../../data/config.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ClassSkill } from './ClassSkill.js';
import { WholeNumber } from '../../systems/WholeNumber.js';

export class Aegis extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.active = false;
    this.shield = 0;
    this.maxShield = 0;
    this.startedAt = -Infinity;
    this.hitAt = -Infinity;
  }

  activate(clock, world) {
    this.active = true;
    this.maxShield = this.player.maxHp * this.settings.shieldShare;
    this.shield = this.maxShield;
    this.startedAt = clock;
    world.sound('aegisUp');
  }

  get endsAt() {
    return this.startedAt + this.settings.duration;
  }

  absorb(amount, clock, world) {
    if (!this.active || this.shield <= 0) return amount;
    const absorbed = Math.min(this.shield, amount);
    this.shield -= absorbed;
    this.hitAt = clock;
    world?.sound('aegisHit');
    return amount - absorbed;
  }

  update(dt, clock, world) {
    if (!this.active) return;
    if (this.shield > 0 && clock < this.endsAt - CONFIG.loop.timeEpsilon) return;
    this.reset();
    if (this.player.alive) this.burst(clock, world);
  }

  burst(clock, world) {
    const { player, settings } = this;
    world.effects.ring(player.x, player.y, settings.color, settings.ring);
    world.effects.sparks(player.x, player.y, settings.color, settings.sparks);
    world.camera.shake(settings.shake);
    world.sound('aegisBurst');
    this.enemiesWithin(world, player, settings.burstRadius).forEach((enemy) => this.strike(enemy, settings.burstMultiplier, clock, world));
  }

  trace(ctx, radius, turn) {
    ctx.beginPath();
    for (let index = 0; index < 6; index++) {
      const angle = turn + (index / 6) * Math.PI * 2;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
  }

  saveBuff(clock) {
    return { left: Math.max(0, this.endsAt - clock), shield: this.shield };
  }

  restoreBuff({ left, shield }, clock) {
    if (left <= 0 || shield <= 0) return;
    const { duration, shieldShare } = this.settings;
    this.active = true;
    this.maxShield = this.player.maxHp * shieldShare;
    this.shield = Math.min(shield, this.maxShield);
    this.startedAt = clock - duration + Math.min(left, duration);
  }

  status(clock) {
    if (!this.active || this.shield <= 0) return null;
    const { duration, burstMultiplier } = this.settings;
    return StatusSystem.timed('aegis', this.endsAt, duration, clock, { shield: WholeNumber.text(this.shield), burstMultiplier });
  }

  render(ctx, clock) {
    if (!this.active) return;
    const { dome, color, core } = this.settings;
    const { x, y } = this.player;
    const age = clock - this.startedAt;
    const radius = (this.player.radius + dome.offset) * (0.6 + 0.4 * Math.min(1, age / dome.open));
    const left = this.shield / this.maxShield;
    const hit = Math.max(0, 1 - (clock - this.hitAt) / dome.hitFlash);
    const ending = this.endsAt - clock < dome.warn ? 0.7 + 0.3 * Math.cos((this.endsAt - clock) * dome.warnRate * Math.PI * 2) : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = (dome.minOpacity + (1 - dome.minOpacity) * left) * ending;
    GlowDisc.render(ctx, 0, 0, radius * 1.4, color, 0.4 + 0.4 * hit);
    this.trace(ctx, radius, clock * dome.spin);
    ctx.strokeStyle = color;
    ctx.lineWidth = dome.line + hit * 3;
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha *= dome.fill + hit * 0.4;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    this.trace(ctx, radius * 0.88, -clock * dome.spin);
    ctx.strokeStyle = core;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
}
