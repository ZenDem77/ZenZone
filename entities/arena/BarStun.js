import { BOSS_BREAK } from '../../data/dungeonBosses.js';
import { BreakGauge } from '../dungeon/BreakGauge.js';

export class BarStun extends BreakGauge {
  constructor({ gains = {}, apart = {} } = {}) {
    super({ ...BOSS_BREAK.gains, ...gains });
    this.apart = apart;
    this.countedAt = {};
    this.small = Object.keys(gains).filter((kind) => !(kind in BOSS_BREAK.gains));
  }

  add(kind, time) {
    const { gainedAt } = this;
    if (time < (this.countedAt[kind] ?? -Infinity) + (this.apart[kind] ?? 0)) return;
    this.countedAt[kind] = time;
    super.add(kind, time);
    if (this.small.includes(kind)) this.gainedAt = gainedAt;
  }
}
