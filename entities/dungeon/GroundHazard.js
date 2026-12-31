import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { HAZARD_VIEW } from '../../data/dungeonBosses.js';
import { WarningZone } from '../../render/WarningZone.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

const TAU = Math.PI * 2;

export class GroundHazard {
  constructor(owner, { x, y, delay, type, radius = 0, angle = 0, length = 0, width = 0, volley = {}, share = 1, sound, drawLanded, onLand = null }) {
    Object.assign(this, { owner, x, y, delay, type, radius, angle, length, width, volley, share, sound, drawLanded, onLand });
    this.moveId = owner?.moveId ?? null;
    this.age = 0;
    this.landed = false;
    this.cued = false;
  }

  get isLane() {
    return this.length > 0;
  }

  get alive() {
    return this.age < this.delay + HAZARD_VIEW.linger;
  }

  update(dt, clock, world) {
    this.age += dt;
    if (this.landed) return;
    const remaining = this.delay - this.age;
    if (this.type !== 'normal' && !this.cued && remaining <= CONFIG.combat.flashDuration) {
      this.cued = true;
      if (!this.volley.cued) world.sound(`${this.type}Cue`, { at: this });
      this.volley.cued = true;
    }
    if (remaining > CONFIG.loop.timeEpsilon) return;
    this.landed = true;
    this.land(clock, world);
  }

  land(clock, world) {
    const { player } = world;
    world.sound(this.sound, { at: this });
    this.onLand?.(world);
    if (!player.alive || this.volley.hit) return;
    if (!this.covers(player)) {
      CombatSystem.resolveMiss(this.type, player, { clock, world, reaches: (spot) => this.covers(spot) });
      return;
    }
    const { outcome } = CombatSystem.resolveHit(this.owner, player, { attackType: this.type, moveId: this.moveId, clock, world, multiplier: this.share, direction: CombatSystem.directionBetween(this, player) });
    if (outcome === 'hit') this.volley.hit = true;
  }

  goldHitIn(player) {
    return this.type === 'gold' && !this.landed && !this.volley.hit && this.covers(player) ? this.delay - this.age : Infinity;
  }

  covers(target) {
    return this.isLane ? CombatSystem.circleInLane(this, this.angle, this, target) : CombatSystem.circlesOverlap(this, target);
  }

  trace(ctx, share) {
    ctx.beginPath();
    if (this.isLane) ctx.rect(0, (-this.width / 2) * share, this.length, this.width * share);
    else ctx.arc(0, 0, this.radius * share, 0, TAU);
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    if (this.landed) {
      this.drawLanded(ctx, this, Easing.clamp01((this.age - this.delay) / HAZARD_VIEW.linger));
      ctx.restore();
      return;
    }
    WarningZone.paint(ctx, (share) => this.trace(ctx, share), HAZARD_VIEW.colors[this.type], this.age / this.delay);
    ctx.restore();
  }
}
