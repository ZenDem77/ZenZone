import { BOSS_BREAK } from '../../data/dungeonBosses.js';
import { BreakGauge } from '../dungeon/BreakGauge.js';

export class BarStun extends BreakGauge {
  constructor({ gains = {} } = {}) {
    super({ ...BOSS_BREAK.gains, ...gains });
    this.small = Object.keys(gains).filter((kind) => !(kind in BOSS_BREAK.gains));
  }

  add(kind, time) {
    const { gainedAt } = this;
    super.add(kind, time);
    if (this.small.includes(kind)) this.gainedAt = gainedAt;
  }
}
