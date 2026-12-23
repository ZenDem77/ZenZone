import { CONFIG } from '../../data/config.js';
import { HAZARD_VIEW } from '../../data/dungeonBosses.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

const TAU = Math.PI * 2;

export class GroundHazard {
  constructor(owner, { x, y, delay, type, radius = 0, angle = 0, length = 0, width = 0, volley = {}, sound, drawLanded, onLand = null }) {
    Object.assign(this, { owner, x, y, delay, type, radius, angle, length, width, volley, sound, drawLanded, onLand });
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
      if (!this.volley.cued) world.sound('redCue', { at: this });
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
      CombatSystem.resolveMiss(this.type, player, { clock, world });
      return;
    }
    const { outcome } = CombatSystem.resolveHit(this.owner, player, { attackType: this.type, clock, world, direction: CombatSystem.directionBetween(this, player) });
    if (outcome === 'hit') this.volley.hit = true;
  }

  covers({ x, y, radius }) {
    const dx = x - this.x;
    const dy = y - this.y;
    if (!this.isLane) return Math.hypot(dx, dy) < this.radius + radius;
    const along = dx * Math.cos(this.angle) + dy * Math.sin(this.angle);
    const across = Math.abs(dy * Math.cos(this.angle) - dx * Math.sin(this.angle));
    return along > -radius && along < this.length + radius && across < this.width / 2 + radius;
  }

  trace(ctx, share) {
    ctx.beginPath();
    if (this.isLane) ctx.rect(0, (-this.width / 2) * share, this.length, this.width * share);
    else ctx.arc(0, 0, this.radius * share, 0, TAU);
  }

  render(ctx) {
    const { floor, fill, line, colors, linger } = HAZARD_VIEW;
    const color = colors[this.type];
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    if (this.landed) {
      this.drawLanded(ctx, this, Math.min(1, (this.age - this.delay) / linger));
      ctx.restore();
      return;
    }
    const progress = this.age / this.delay;
    ctx.fillStyle = color;
    ctx.globalAlpha = floor;
    this.trace(ctx, 1);
    ctx.fill();
    ctx.globalAlpha = fill;
    this.trace(ctx, progress);
    ctx.fill();
    ctx.globalAlpha = 0.6 + 0.4 * progress;
    this.trace(ctx, 1);
    const outline = CONFIG.theme.telegraphOutline;
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = line + outline.width;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.restore();
  }
}
