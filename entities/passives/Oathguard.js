import { CONFIG } from '../../data/config.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ClassPassive } from './ClassPassive.js';

export class Oathguard extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.readyUntil = -Infinity;
  }

  reset() {
    this.readyUntil = -Infinity;
  }

  isReady(clock) {
    return clock <= this.readyUntil + CONFIG.loop.timeEpsilon;
  }

  damageTaken() {
    return this.settings.damageTaken;
  }

  onDefense(clock, world) {
    this.readyUntil = clock + this.settings.window;
    world.sound('oathReady');
  }

  takeSwing(clock, world) {
    if (!this.isReady(clock)) return 1;
    this.reset();
    world.effects.ring(this.player.x, this.player.y, this.settings.color, this.settings.ring);
    world.sound('oathStrike');
    return this.settings.swingMultiplier;
  }

  saveBuff(clock) {
    return { left: Math.max(0, this.readyUntil - clock) };
  }

  restoreBuff({ left }, clock) {
    if (left > 0) this.readyUntil = clock + Math.min(left, this.settings.window);
  }

  status(clock) {
    const { window, swingMultiplier } = this.settings;
    return StatusSystem.timed('oathguard', this.readyUntil, window, clock, { swingMultiplier });
  }

  render(ctx, clock) {
    if (!this.isReady(clock)) return;
    const { glow, guard, color } = this.settings;
    const wave = 0.8 + 0.2 * Math.sin(clock * glow.pulse * Math.PI * 2);
    const { x, y } = this.player;
    GlowDisc.render(ctx, x, y, glow.radius, color, glow.opacity * wave);
    const left = Math.min(1, (this.readyUntil - clock) / this.settings.window);
    const span = (Math.PI * 2) / guard.arcs;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = guard.line;
    ctx.lineCap = 'round';
    for (let index = 0; index < guard.arcs; index++) {
      const start = clock * guard.spin + index * span;
      ctx.beginPath();
      ctx.arc(x, y, guard.radius, start, start + Math.max(0, span - guard.gap) * left);
      ctx.stroke();
    }
    ctx.restore();
  }
}
