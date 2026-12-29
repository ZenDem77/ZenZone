import { CONFIG } from '../../data/config.js';
import { WoundSystem } from '../../systems/WoundSystem.js';
import { Enemy } from '../Enemy.js';

export class Mender extends Enemy {
  constructor(...parameters) {
    super(...parameters);
    this.nextMendAt = this.tier.mend.first;
    this.mendStart = 0;
    this.patients = [];
  }

  get channeling() {
    return this.state === 'busy';
  }

  wounded(world) {
    const { reach, below } = this.tier.mend;
    return world.enemies.filter((ally) => ally !== this && ally.alive && !WoundSystem.stopsHealing(ally) && ally.hp < ally.maxHp * below && Math.hypot(ally.x - this.x, ally.y - this.y) < reach);
  }

  startAction(world) {
    if (this.time < this.nextMendAt) return false;
    this.patients = this.wounded(world);
    if (this.patients.length === 0) return false;
    this.state = 'busy';
    this.mendStart = this.time;
    world.sound('mendCast', { at: this });
    return true;
  }

  updateAction() {
    const { channel, cooldown, share } = this.tier.mend;
    this.patients = this.patients.filter((ally) => ally.alive && !WoundSystem.stopsHealing(ally));
    if (this.time - this.mendStart < channel - CONFIG.loop.timeEpsilon) return;
    for (const ally of this.patients) {
      ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * share);
      ally.regenGlow = 1;
    }
    this.nextMendAt = this.time + cooldown;
    this.state = 'chasing';
  }

  startStun(...parameters) {
    if (this.channeling) this.nextMendAt = this.time + this.tier.mend.cooldown;
    super.startStun(...parameters);
  }

  render(ctx, clock) {
    if (this.channeling) this.renderBeams(ctx);
    super.render(ctx, clock);
    ctx.save();
    ctx.translate(this.x, this.y - this.radius * 0.95);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = this.outlineColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    [[-3, -9], [3, -9], [3, -3], [9, -3], [9, 3], [3, 3], [3, 9], [-3, 9], [-3, 3], [-9, 3], [-9, -3], [-3, -3]].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  renderBeams(ctx) {
    const { color, width, halo, channel } = this.tier.mend;
    const progress = Math.min(1, (this.time - this.mendStart) / channel);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.globalAlpha *= 0.35 + progress * 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + halo * (1 - progress) + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = width * (0.4 + progress * 0.6);
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -this.time * 90;
    for (const ally of this.patients) {
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.quadraticCurveTo((this.x + ally.x) / 2, (this.y + ally.y) / 2 - 46, ally.x, ally.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
