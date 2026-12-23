import { CONFIG } from '../../data/config.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ClassSkill } from './ClassSkill.js';

export class GaleStep extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.fastUntil = -Infinity;
  }

  activate(clock, world, moveDirection) {
    const { player, settings } = this;
    const direction = player.chooseDashDirection(moveDirection, player.aimPoint);
    const from = { x: player.x, y: player.y };
    const distance = player.freeDistance(direction, settings.distance, world);
    player.forcedMove = null;
    player.dashEndsAt = clock;
    player.move(direction, distance);
    player.guard(clock, settings.invincibility);
    player.dashCharges = CONFIG.dash.charges;
    player.dashCooldownEndsAt = null;
    this.fastUntil = clock + settings.duration;
    for (let index = 0; index < settings.ghosts.count; index++) {
      const share = index / settings.ghosts.count;
      world.effects.ghost(from.x + (player.x - from.x) * share, from.y + (player.y - from.y) * share, player.radius, settings.color, settings.ghosts);
    }
    world.effects.ring(from.x, from.y, settings.color, settings.ring);
    world.effects.ring(player.x, player.y, settings.color, settings.ring);
    world.sound('galeStep');
  }

  isFast(clock) {
    return clock < this.fastUntil - CONFIG.loop.timeEpsilon;
  }

  arrowPierce(clock) {
    const { pierce, pierceDamage } = this.settings;
    return this.isFast(clock) ? { count: pierce, damage: pierceDamage } : null;
  }

  freesCharge(clock) {
    return this.isFast(clock);
  }

  moveMultiplier(clock) {
    return this.isFast(clock) ? 1 + this.settings.speedBonus : 1;
  }

  saveBuff(clock) {
    return { left: Math.max(0, this.fastUntil - clock) };
  }

  restoreBuff({ left }, clock) {
    if (left > 0) this.fastUntil = clock + Math.min(left, this.settings.duration);
  }

  status(clock) {
    const { duration, speedBonus, pierce, pierceDamage } = this.settings;
    return StatusSystem.timed('galeStep', this.fastUntil, duration, clock, { speedBonusPct: StatusSystem.percent(speedBonus), pierce, pierceDamagePct: StatusSystem.percent(pierceDamage) });
  }

  render(ctx, clock) {
    const { x, y, radius, moveInput } = this.player;
    if (!this.isFast(clock) || (moveInput.x === 0 && moveInput.y === 0)) return;
    const { streaks, color } = this.settings;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(moveInput.y, moveInput.x));
    ctx.strokeStyle = color;
    ctx.lineWidth = streaks.line;
    ctx.lineCap = 'round';
    for (let index = 0; index < streaks.count; index++) {
      const life = (clock * streaks.rate + index * 0.37) % 1;
      const side = (index - (streaks.count - 1) / 2) * streaks.gap;
      const back = -radius - 4 - life * streaks.length;
      ctx.globalAlpha = streaks.opacity * (1 - life);
      ctx.beginPath();
      ctx.moveTo(back, side);
      ctx.lineTo(back - streaks.length * (1 - life), side);
      ctx.stroke();
    }
    ctx.restore();
  }
}
