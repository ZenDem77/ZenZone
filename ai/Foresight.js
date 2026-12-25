import { CONFIG } from '../data/config.js';

const ABLE = ['idle', 'returning', 'alerted', 'chasing', 'recovery'];

export class Foresight {
  constructor(enemy) {
    this.enemy = enemy;
    this.lead = 0;
    this.drop();
  }

  drop() {
    this.start = null;
    this.ready = null;
    this.at = Infinity;
  }

  get waiting() {
    return this.start !== null;
  }

  begin(world, start, { at = null, ready = null } = {}) {
    const { enemy } = this;
    this.lead = world.player?.zanshin?.foresee(enemy, enemy.omen, world) ?? 0;
    if (this.lead === 0 && at === null) {
      start();
      return;
    }
    this.start = start;
    this.ready = ready;
    this.at = at ?? enemy.time + this.lead;
  }

  hold(at, start) {
    this.start = start;
    this.ready = null;
    this.at = at;
  }

  update(world) {
    if (!this.waiting) return;
    const { enemy } = this;
    const { time, state, brain } = enemy;
    const lost = brain && !['chasing', 'recovery'].includes(state);
    if (lost || !ABLE.includes(state) || !world.player.alive || brain?.heavyDodge.active) {
      this.drop();
      return;
    }
    if (time < this.at - CONFIG.loop.timeEpsilon || (brain && brain.heavyDodge.pendingAt !== null)) return;
    if (this.ready && !this.ready() && time < this.at + this.lead) return;
    const { start } = this;
    this.drop();
    start();
  }
}
