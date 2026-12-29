import { BOSS_BREAK } from '../../data/dungeonBosses.js';

export class BreakGauge {
  constructor(gains = BOSS_BREAK.gains) {
    this.gains = gains;
    this.marks = [];
    this.value = 0;
    this.seen = null;
    this.gainedAt = -Infinity;
  }

  get full() {
    return this.value >= 1 - 1e-6;
  }

  add(kind, time) {
    const gain = this.gains[kind];
    if (!gain) return;
    this.value = Math.min(1, this.value + gain);
    this.gainedAt = time;
  }

  watchBoss() {}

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
