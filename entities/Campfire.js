import { CAMPFIRE, ITEM_TEXT } from '../data/usableItems.js';
import { CampRenderer } from '../render/CampRenderer.js';

export class Campfire {
  constructor({ x, y }, share) {
    this.x = x;
    this.y = y;
    this.share = share;
    this.left = share;
    this.age = 0;
    this.outAge = null;
    this.stillFor = 0;
    this.sitting = false;
    this.seat = 0;
    this.last = null;
  }

  get lit() {
    return this.outAge === null;
  }

  get gone() {
    return !this.lit && this.outAge >= CAMPFIRE.fadeOut;
  }

  isNear(point) {
    return Math.hypot(point.x - this.x, point.y - this.y) <= CAMPFIRE.reach;
  }

  update(dt, world) {
    const { player } = world;
    this.age += dt;
    if (!this.lit) this.outAge += dt;
    this.watch(dt, player);
    const step = dt / CAMPFIRE.sitTime;
    this.seat = Math.max(0, Math.min(1, this.seat + (this.sitting ? step : -step)));
    if (!this.lit) return;
    if (this.sitting) this.heal(dt, player);
    if (world.isFighting()) {
      world.announce(ITEM_TEXT.campfire.noticed);
      this.putOut(world);
    } else if (this.age >= CAMPFIRE.burnTime || this.left <= 0) this.putOut(world);
  }

  watch(dt, player) {
    const moved = this.last ? Math.hypot(player.x - this.last.x, player.y - this.last.y) : 0;
    this.last = { x: player.x, y: player.y };
    this.stillFor = moved > CAMPFIRE.still * dt * 60 ? 0 : this.stillFor + dt;
    this.sitting = this.lit && this.isNear(player) && this.stillFor >= CAMPFIRE.settle && !player.heavy.charging;
  }

  heal(dt, player) {
    const before = player.hp;
    player.heal(player.maxHp * Math.min(this.left, CAMPFIRE.healPerSecond * dt));
    this.left = Math.max(0, this.left - (player.hp - before) / player.maxHp);
    if (this.left < 1e-6) this.left = 0;
  }

  putOut(world) {
    this.outAge = 0;
    this.sitting = false;
    world.sound('campfireOut', { at: this });
  }

  render(ctx, time) {
    ctx.save();
    if (!this.lit) ctx.globalAlpha *= Math.max(0, 1 - this.outAge / CAMPFIRE.fadeOut);
    CampRenderer.fire(ctx, this, time, this.lit);
    ctx.restore();
  }

  renderBar(ctx) {
    if (!this.lit || this.seat <= 0) return;
    const { width, height, lift, back, fill } = CAMPFIRE.bar;
    ctx.save();
    ctx.globalAlpha *= this.seat;
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.roundRect(this.x - width / 2 - 1.5, this.y - lift - 1.5, width + 3, height + 3, height);
    ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(this.x - width / 2, this.y - lift, Math.max(height, (width * this.left) / this.share), height, height / 2);
    ctx.fill();
    ctx.restore();
  }

  pose(ctx, player) {
    if (this.seat <= 0) return;
    const { squash, stretch, drop } = CAMPFIRE.sit;
    const share = this.seat * this.seat * (3 - 2 * this.seat);
    ctx.translate(player.x, player.y + drop * share);
    ctx.scale(1 + (stretch - 1) * share, 1 + (squash - 1) * share);
    ctx.translate(-player.x, -player.y);
  }
}
