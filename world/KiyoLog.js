import { KIYO_LAKE } from '../data/kiyo/lake.js';

export class KiyoLog {
  constructor(data = null) {
    this.seen = data?.seen === true;
    this.beaten = data?.beaten === true;
    this.owed = data?.owed === true;
    this.rest = Number.isFinite(data?.rest) ? Math.min(KIYO_LAKE.rest, Math.max(0, data.rest)) : 0;
  }

  serialize() {
    return { seen: this.seen, beaten: this.beaten, owed: this.owed, rest: this.rest };
  }
}
