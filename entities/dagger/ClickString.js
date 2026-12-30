import { CONFIG } from '../../data/config.js';
import { DAGGER_FOLLOW } from '../../data/dagger/combat.js';

const EPSILON = CONFIG.loop.timeEpsilon;
const AFTER_FOLLOW = 2;

export class ClickString {
  constructor({ cuts, restart }) {
    this.cuts = cuts;
    this.restart = restart;
    this.reset();
  }

  reset() {
    this.index = 0;
    this.last = -Infinity;
    this.follow = null;
  }

  hold(until) {
    if (this.index > 0) this.last = Math.max(this.last, until);
  }

  follows(clock) {
    return this.follow !== null && clock <= this.follow.until + EPSILON;
  }

  arm(kind, { perfect = false, target = null }, clock) {
    const until = clock + DAGGER_FOLLOW.window;
    if (this.follows(clock) && this.follow.perfect && !perfect) this.follow.until = until;
    else this.follow = { kind, perfect, target, thrown: false, until };
  }

  next(clock, find = (target) => target) {
    return this.nextFollow(clock, find) ?? this.nextCut(clock);
  }

  nextFollow(clock, find) {
    if (!this.follows(clock)) return null;
    const { follow } = this;
    const { kind, perfect, thrown } = follow;
    const target = find(follow.target, thrown);
    if (!thrown) {
      if (!target) return null;
      Object.assign(follow, { target, thrown: true, until: clock + DAGGER_FOLLOW.window });
      return { id: 'throw', kind, perfect, target, ...DAGGER_FOLLOW.throw };
    }
    this.follow = null;
    this.index = AFTER_FOLLOW;
    this.last = clock;
    if (!target) return null;
    return { id: kind, perfect, target, ...DAGGER_FOLLOW[kind], multiplier: perfect ? DAGGER_FOLLOW.perfect : DAGGER_FOLLOW.second };
  }

  nextCut(clock) {
    if (clock - this.last > this.restart + EPSILON) this.index = 0;
    const cut = this.cuts[this.index];
    this.index = (this.index + 1) % this.cuts.length;
    this.last = clock;
    return { ...cut, perfect: false };
  }
}
