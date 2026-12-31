import { CONFIG } from '../../data/config.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ClassPassive } from './ClassPassive.js';

export class NotDoneYet extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.readyAt = -Infinity;
    this.spent = false;
  }

  reset() {
    this.spent = false;
  }

  isReady(clock, world) {
    if (this.player.blood.filled < 0.5) return false;
    return world?.boss ? !this.spent : clock >= this.readyAt - CONFIG.loop.timeEpsilon;
  }

  survive(amount, clock, world) {
    const { player } = this;
    if (amount < player.hp || !this.isReady(clock, world)) return amount;
    const { share, rest, guard } = this.settings;
    this.readyAt = clock + rest;
    if (world?.boss) this.spent = true;
    player.blood.set(0);
    player.hp = player.maxHp * share;
    player.guard(clock, guard);
    if (world) world.rescue = { id: 'notDoneYet', guard: this };
    return 0;
  }

  release(world) {
    const { player } = this;
    const { guard, shout, color, ring } = this.settings;
    player.guard(world.game.clock, guard);
    player.showFeedback(shout, color, world.game.clock);
    world.effects.ring(player.x, player.y, color, ring);
  }

  save(clock) {
    return { left: Math.max(0, this.readyAt - clock), ...(this.spent ? { spent: true } : {}) };
  }

  load(data, clock) {
    if (data?.left > 0) this.readyAt = clock + Math.min(data.left, this.settings.rest);
    this.spent = data?.spent === true;
  }

  status(clock, world) {
    if (world?.boss) return null;
    return StatusSystem.timed('notDoneYet', this.readyAt, this.settings.rest, clock);
  }
}
