import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { CueRing } from '../../ui/CueRing.js';
import { Enemy } from '../Enemy.js';

export class Burrower extends Enemy {
  constructor(...parameters) {
    super(...parameters);
    this.diveStart = 0;
    this.diveHeard = true;
  }

  get burrowed() {
    return this.state === 'busy' || (this.state === 'windup' && this.attackStyle === 'burrow');
  }

  get intangible() {
    return this.burrowed;
  }

  get omen() {
    return 'gold';
  }

  isInvincible(clock) {
    return this.burrowed || super.isInvincible(clock);
  }

  beginWindup(options) {
    if (this.state === 'busy') {
      super.beginWindup(options);
      return;
    }
    this.state = 'busy';
    this.diveStart = this.time;
    this.diveHeard = false;
  }

  updateAction(dt, world) {
    const { sink, speed, maxTime, close } = this.tier.dig;
    if (!this.diveHeard) {
      this.diveHeard = true;
      world.sound('burrowDive', { at: this });
    }
    const elapsed = this.time - this.diveStart;
    if (elapsed < sink) return;
    const quarry = this.quarry(world);
    const distance = Math.hypot(quarry.x - this.x, quarry.y - this.y);
    if (distance > close && elapsed < sink + maxTime) {
      const step = Math.min(distance, speed * dt) / distance;
      this.x += (quarry.x - this.x) * step;
      this.y += (quarry.y - this.y) * step;
      return;
    }
    this.attackStyle = 'burrow';
    this.beginWindup();
  }

  trackTarget() {}

  strike(clock, world) {
    const { player } = world;
    const { eruption, sparks, shake, dust } = this.tier.dig;
    this.startRecovery();
    world.sound('burrowErupt', { at: this });
    world.effects.ring(this.x, this.y, dust, eruption);
    world.effects.sparks(this.x, this.y, dust, sparks);
    world.camera.shake(shake);
    const reach = { x: this.x, y: this.y, radius: this.behavior.burrow.radius };
    if (player.alive && CombatSystem.circlesOverlap(reach, player)) CombatSystem.resolveHit(this, player, { attackType: 'gold', clock, world });
    else CombatSystem.resolveMiss('gold', player, { clock, world, reaches: (spot) => CombatSystem.circlesOverlap(reach, spot) });
  }

  sinkProgress() {
    return this.state === 'busy' ? Math.min(1, (this.time - this.diveStart) / this.tier.dig.sink) : 1;
  }

  render(ctx, clock) {
    if (!this.burrowed) {
      super.render(ctx, clock);
      return;
    }
    const sunk = this.sinkProgress();
    if (sunk < 1) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.scale(1 - sunk * 0.9, 1 - sunk * 0.9);
      ctx.translate(-this.x, -this.y);
      super.render(ctx, clock);
      ctx.restore();
    }
    this.renderMound(ctx, sunk);
    if (this.state !== 'windup') return;
    this.renderWarning(ctx);
    if (this.isFlashing()) CueRing.render(ctx, this.x, this.y, this.radius, CONFIG.theme.telegraph.gold, this.cueRemaining());
  }

  renderMound(ctx, sunk) {
    const { mound, dust, crumbs } = this.tier.dig;
    const shake = this.state === 'windup' ? 1 + this.expression.intensity() : 1;
    ctx.save();
    ctx.translate(this.x + Math.sin(this.time * 40) * shake, this.y);
    ctx.globalAlpha *= sunk;
    ctx.fillStyle = mound;
    ctx.strokeStyle = CONFIG.enemyView.outlineColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 6, this.radius * 1.05, this.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = dust;
    for (let index = 0; index < crumbs; index++) {
      const angle = (index / crumbs) * Math.PI * 2 + this.diveStart;
      const hop = Math.abs(Math.sin(this.time * 9 + index * 1.7)) * 9 * shake;
      const size = 2.5 + (index % 3);
      ctx.fillRect(Math.cos(angle) * this.radius * 0.95 - size / 2, 6 + Math.sin(angle) * this.radius * 0.5 - hop - size / 2, size, size);
    }
    ctx.restore();
  }

  renderWarning(ctx) {
    const { radius } = this.behavior.burrow;
    const progress = this.expression.intensity();
    ctx.save();
    ctx.strokeStyle = CONFIG.theme.telegraph.gold;
    ctx.fillStyle = CONFIG.theme.telegraph.gold;
    ctx.lineWidth = 3;
    ctx.globalAlpha *= 0.14 + progress * 0.14;
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius * progress, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
