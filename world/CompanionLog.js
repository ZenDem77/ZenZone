import { BOND } from '../data/companion.js';
import { KEEPSAKES } from '../data/keepsakes.js';

export class CompanionLog {
  constructor(data = null) {
    this.found = data?.found === true;
    this.named = this.found && data?.named === true;
    this.points = Number.isInteger(data?.points) && data.points > 0 ? data.points : 0;
    this.counted = new Set((Array.isArray(data?.counted) ? data.counted : []).filter((key) => typeof key === 'string'));
    this.worn = Object.hasOwn(KEEPSAKES, data?.worn) ? data.worn : null;
    this.mended = data?.mended === true;
  }

  get rank() {
    const reached = BOND.ranks.findLastIndex(({ at }) => this.points >= at);
    const top = BOND.ranks.length - 1;
    return reached === top && !this.mended ? top - 1 : reached;
  }

  get soulbound() {
    return this.rank === BOND.ranks.length - 1;
  }

  get canWear() {
    return this.found && this.rank >= 1;
  }

  add(kind, key = null) {
    if (key !== null) {
      const id = `${kind}:${key}`;
      if (this.counted.has(id)) return false;
      this.counted.add(id);
    }
    this.points += BOND.points[kind];
    return true;
  }

  wear(id) {
    this.worn = this.worn === id ? null : id;
  }

  serialize() {
    return { found: this.found, named: this.named, points: this.points, counted: [...this.counted], worn: this.worn, mended: this.mended };
  }
}
