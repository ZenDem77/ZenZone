import { BOSS_BREAK } from '../../data/dungeonBosses.js';

export class BreakGauge {
  constructor() {
    this.value = 0;
    this.seen = null;
    this.gainedAt = -Infinity;
  }

  get full() {
    return this.value >= 1 - 1e-6;
  }

  add(kind, time) {
    this.value = Math.min(1, this.value + BOSS_BREAK.gains[kind]);
    this.gainedAt = time;
  }

  reset() {
    this.value = 0;
  }

  watch({ counters }, time) {
    const dodges = counters.dodges.red + counters.dodges.gold;
    const { defends } = counters;
    const { seen } = this;
    this.seen = { dodges, defends };
    if (!seen) return;
    if (defends > seen.defends) this.add('parry', time);
    else if (dodges > seen.dodges && time - this.gainedAt > BOSS_BREAK.dodgeGap) this.add('dodge', time);
  }
}
