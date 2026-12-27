import { CONFIG } from '../../data/config.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Arrow } from '../Arrow.js';
import { ClassSkill } from './ClassSkill.js';

export class Starfall extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.zone = null;
  }

  get ticks() {
    return Math.round(this.settings.duration / this.settings.interval);
  }

  aimShape() {
    const { castRange, radius } = this.settings;
    const { player } = this;
    const distance = Math.min(castRange, Math.hypot(player.aimPoint.x - player.x, player.aimPoint.y - player.y));
    return { x: player.x + Math.cos(player.aimAngle) * distance, y: player.y + Math.sin(player.aimAngle) * distance, radius };
  }

  activate(clock, world) {
    const { player } = this;
    const { x, y } = this.aimShape();
    this.zone = {
      x,
      y,
      startedAt: clock,
      ticksDone: 0,
      arrows: this.planArrows(),
    };
    world.effects.ring(player.x, player.y, this.settings.color, this.settings.ring);
    world.sound('starfallCast');
  }

  planArrows() {
    const { arrows, radius, duration } = this.settings;
    const random = new SeededRandom(arrows.seed);
    return Array.from({ length: arrows.count }, (_, index) => {
      const angle = random.range(0, Math.PI * 2);
      const distance = Math.sqrt(random.range(0, 1)) * (radius - 8);
      return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, lands: ((index + 1) / arrows.count) * duration };
    });
  }

  update(dt, clock, world) {
    const { zone, settings } = this;
    if (!zone) return;
    const age = clock - zone.startedAt;
    if (age <= settings.duration + CONFIG.loop.timeEpsilon) {
      this.enemiesWithin(world, zone, settings.radius).forEach((enemy) => enemy.applySlow(settings.slow, settings.slowLinger));
    }
    while (zone.ticksDone < this.ticks && age >= (zone.ticksDone + 1) * settings.interval - CONFIG.loop.timeEpsilon) {
      zone.ticksDone++;
      world.sound('starfallHit', { at: zone });
      this.enemiesWithin(world, zone, settings.radius).forEach((enemy) => this.strike(enemy, settings.totalMultiplier / this.ticks, clock, world));
    }
    if (age > settings.duration + settings.arrows.stick) this.zone = null;
  }

  renderGround(ctx, clock) {
    if (!this.zone) return;
    const { zone: look, color, core, radius, duration } = this.settings;
    const age = clock - this.zone.startedAt;
    const open = Math.min(1, age / look.open);
    const alpha = Math.max(0, Math.min(1, 1 - (age - duration) / look.close));
    ctx.save();
    ctx.translate(this.zone.x, this.zone.y);
    ctx.globalAlpha = alpha * look.fill;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, radius * open, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = color;
    ctx.lineWidth = look.line;
    ctx.setLineDash(look.dash);
    ctx.rotate(clock * look.spin);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = core;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = alpha * 0.4;
    this.traceStar(ctx, radius * open);
    ctx.stroke();
    ctx.restore();
  }

  traceStar(ctx, radius) {
    ctx.beginPath();
    for (let index = 0; index <= 5; index++) {
      const angle = ((index * 2) / 5) * Math.PI * 2;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
  }

  render(ctx, clock) {
    if (!this.zone) return;
    const { arrows, color } = this.settings;
    const age = clock - this.zone.startedAt;
    const angle = Math.atan2(arrows.height, -arrows.lean);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (const arrow of this.zone.arrows) {
      const since = age - arrow.lands;
      if (since < -arrows.fall || since > arrows.stick) continue;
      const left = Math.max(0, -since / arrows.fall);
      const x = this.zone.x + arrow.x + arrows.lean * left;
      const y = this.zone.y + arrow.y - arrows.height * left;
      const alpha = since > 0 ? 1 - since / arrows.stick : 1 - left * 0.6;
      if (left > 0) {
        ctx.globalAlpha = alpha * 0.5;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + arrows.lean * 0.25, y - arrows.height * 0.25);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      Arrow.drawShape(ctx, x, y, angle, alpha, arrows.scale);
    }
    ctx.restore();
  }
}
