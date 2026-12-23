import { CONFIG } from '../../data/config.js';
import { Enemy } from '../Enemy.js';

export class Summoner extends Enemy {
  constructor(...parameters) {
    super(...parameters);
    this.nextCallAt = this.tier.call.first;
    this.callStart = 0;
  }

  brood(world) {
    return world.enemies.filter((enemy) => enemy.alive && enemy.owner === this).length;
  }

  startAction(world) {
    const { max } = this.tier.call;
    if (this.time < this.nextCallAt || this.brood(world) >= max) return false;
    this.state = 'busy';
    this.callStart = this.time;
    world.sound('summonCall', { at: this });
    return true;
  }

  updateAction(dt, world) {
    const { channel, cooldown, count, max } = this.tier.call;
    if (this.time - this.callStart < channel - CONFIG.loop.timeEpsilon) return;
    this.nextCallAt = this.time + cooldown;
    this.state = 'chasing';
    world.spawnMinions?.(this, 'spawnling', Math.min(count, max - this.brood(world)));
  }

  startStun(...parameters) {
    if (this.state === 'busy') this.nextCallAt = this.time + this.tier.call.cooldown;
    super.startStun(...parameters);
  }

  render(ctx, clock) {
    const { color, radius, width, channel } = this.tier.call;
    const calling = this.state === 'busy' ? Math.min(1, (this.time - this.callStart) / channel) : 0;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    if (calling > 0) {
      ctx.lineWidth = width;
      ctx.globalAlpha *= 0.4 + calling * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * calling);
      ctx.stroke();
      ctx.rotate(this.time * 2);
      ctx.lineWidth = 2;
      for (const turn of [0, Math.PI]) {
        ctx.beginPath();
        for (let corner = 0; corner < 3; corner++) ctx.lineTo(Math.cos(turn + (corner / 3) * Math.PI * 2) * radius, Math.sin(turn + (corner / 3) * Math.PI * 2) * radius);
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
    super.render(ctx, clock);
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = this.tier.mapDot.color;
    ctx.lineWidth = 1.5;
    for (let index = 0; index < 3; index++) {
      const angle = this.time * 1.8 + (index / 3) * Math.PI * 2;
      const reach = this.radius + 14;
      ctx.beginPath();
      ctx.arc(this.x + Math.cos(angle) * reach, this.y + Math.sin(angle) * reach, 5 + calling * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
