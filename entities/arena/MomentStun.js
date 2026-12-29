import { ARENA_STUN } from '../../data/arena.js';

export class MomentStun {
  constructor({ at, rest = ARENA_STUN.rest }) {
    this.marks = at;
    this.rest = rest;
    this.passed = 0;
    this.used = 0;
    this.value = 0;
    this.seen = null;
    this.time = 0;
    this.openAt = -Infinity;
    this.gainedAt = -Infinity;
  }

  get full() {
    return this.passed > this.used && this.time >= this.openAt;
  }

  add() {}

  watch(player, time) {
    this.time = time;
    this.seen ??= { openAt: this.openAt = time + this.rest };
  }

  watchBoss({ hp, maxHp }) {
    const share = hp / maxHp;
    this.passed = this.marks.filter((mark) => share <= mark).length;
    const from = this.marks[this.passed - 1] ?? 1;
    const to = this.marks[this.passed];
    if (this.passed > this.used) this.value = 1;
    else this.value = to === undefined ? 0 : (from - share) / (from - to);
  }

  reset() {
    this.used = this.passed;
    this.value = 0;
  }
}
