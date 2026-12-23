import { APEX_AI } from '../data/zen.js';

export class GreedWatch {
  constructor() {
    this.kind = null;
    this.age = 0;
  }

  get noticed() {
    return this.kind && this.age >= APEX_AI.greed[this.kind] ? this.kind : null;
  }

  watch(player, dt, clock) {
    const kind = GreedWatch.kindOf(player, clock);
    this.age = kind === this.kind ? this.age + dt : 0;
    this.kind = kind;
  }

  static kindOf({ healSkill, heavy }, clock) {
    if (healSkill.isActive(clock)) return 'heal';
    return heavy.charging ? 'charge' : null;
  }
}
