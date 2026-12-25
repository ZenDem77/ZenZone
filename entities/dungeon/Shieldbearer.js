import { CombatSystem } from '../../systems/CombatSystem.js';
import { Enemy } from '../Enemy.js';

const HALF = Math.PI / 360;

export class Shieldbearer extends Enemy {
  constructor(...parameters) {
    super(...parameters);
    this.brokenUntil = -Infinity;
    this.blockedAt = -Infinity;
  }

  get shieldUp() {
    return this.time >= this.brokenUntil && this.state !== 'staggered' && this.state !== 'recovery';
  }

  facesAttacker(attacker) {
    const toward = Math.atan2(attacker.y - this.y, attacker.x - this.x) - this.angle;
    return Math.abs(Math.atan2(Math.sin(toward), Math.cos(toward))) <= this.tier.shield.arcDegrees * HALF;
  }

  blocksHit(attacker, attackType, world) {
    if (!attacker || !this.shieldUp || !this.facesAttacker(attacker)) return false;
    const { face, sparks, shatter, broken } = this.tier.shield;
    const direction = CombatSystem.directionBetween(this, attacker);
    const at = { x: this.x + direction.x * this.radius, y: this.y + direction.y * this.radius };
    if (attackType === 'heavy') {
      this.brokenUntil = this.time + broken;
      world.sound('shieldBreak', { at: this });
      world.effects.sparks(at.x, at.y, face, shatter);
      return false;
    }
    if (attackType !== 'normal' && attackType !== 'beast') return false;
    this.blockedAt = this.time;
    world.sound('shieldBlock', { at: this });
    world.effects.fanSparks(at.x, at.y, Math.atan2(direction.y, direction.x), face, sparks);
    return true;
  }

  render(ctx, clock) {
    super.render(ctx, clock);
    if (this.time < this.brokenUntil) return;
    const { arcDegrees, offset, width, face, edge, flash } = this.tier.shield;
    const half = arcDegrees * HALF * (this.shieldUp ? 1 : 0.55);
    const recent = Math.max(0, 1 - (this.time - this.blockedAt) / flash);
    const radius = this.radius + offset + recent * 5;
    ctx.save();
    ctx.globalAlpha *= this.shieldUp ? 1 : 0.4;
    ctx.lineCap = 'round';
    for (const [color, size] of [[edge, width + 5], [recent > 0 ? '#ffffff' : face, width]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.arc(this.x, this.y, radius, this.angle - half, this.angle + half);
      ctx.stroke();
    }
    ctx.fillStyle = edge;
    for (const side of [-0.6, 0, 0.6]) {
      ctx.beginPath();
      ctx.arc(this.x + Math.cos(this.angle + half * side) * radius, this.y + Math.sin(this.angle + half * side) * radius, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
