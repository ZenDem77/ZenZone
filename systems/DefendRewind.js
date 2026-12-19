import { CONFIG } from '../data/config.js';
import { CombatSystem } from './CombatSystem.js';

export class DefendRewind {
  constructor() {
    this.views = new Map();
    this.pending = [];
    this.clock = 0;
  }

  observe(player, frame, clock) {
    this.clock = clock;
    if (player && frame?.viewClock !== null && frame?.viewClock !== undefined) this.views.set(player, frame.viewClock);
  }

  rewind(player) {
    const view = this.views.get(player);
    if (view === undefined) return 0;
    return Math.max(0, Math.min(CONFIG.net.defendRewind, this.clock - view));
  }

  defers(target) {
    return this.views.has(target) && this.rewind(target) > CONFIG.loop.timeEpsilon;
  }

  defer(attacker, target, options) {
    this.pending.push({ attacker, target, options, at: options.clock });
  }

  hitIn(player) {
    return Math.min(Infinity, ...this.pending.filter((hit) => hit.target === player).map((hit) => hit.at - this.clock));
  }

  seen(target, at) {
    return this.clock - this.rewind(target) >= at - CONFIG.loop.timeEpsilon;
  }

  update(clock, world) {
    this.clock = clock;
    const due = this.pending.filter(({ target, at }) => !target.alive || this.seen(target, at) || target.isDefending?.());
    if (due.length === 0) return;
    this.pending = this.pending.filter((hit) => !due.includes(hit));
    due.forEach(({ attacker, target, options, at }) => {
      CombatSystem.resolveHit(attacker, target, { ...options, clock, world, rewound: this.seen(target, at) });
    });
  }
}
