import { STACK_BARS } from '../../data/stackBars.js';

const { near: NEAR, full: FULL, follow: FOLLOW, settle: SETTLE } = STACK_BARS;
const EDGE = 1e-6;

export class StackMeter {
  constructor(pieces) {
    this.pieces = pieces;
    this.time = 0;
    this.snap(null);
  }

  snap(stacks) {
    this.share = stacks?.share ?? 0;
    this.spends = stacks?.spends ?? 0;
    this.tally = stacks?.tally ?? 0;
    this.talliedAt = -Infinity;
    this.shown = this.share;
    this.tight = this.full ? 1 : 0;
    this.pops = Array(this.pieces).fill(-Infinity);
    this.falls = Array(this.pieces).fill(-Infinity);
    this.sweptAt = -Infinity;
  }

  get full() {
    return this.share > 1 - EDGE && this.shown > FULL;
  }

  get sweep() {
    return Math.min(1, (this.time - this.sweptAt) / STACK_BARS.sweep);
  }

  get tallyPop() {
    return Math.max(0, 1 - (this.time - this.talliedAt) / STACK_BARS.pop) ** 2;
  }

  noteTally(tally) {
    if (tally > this.tally) this.talliedAt = this.time;
    this.tally = tally;
  }

  count(share) {
    return Math.floor(share * this.pieces + EDGE);
  }

  pop(index) {
    const share = (this.time - this.pops[index]) / STACK_BARS.pop;
    return share < 0 || share > 1 ? 0 : (1 - share) ** 2;
  }

  fall(index) {
    return Math.min(1, (this.time - this.falls[index]) / STACK_BARS.fall);
  }

  lit(index) {
    return Math.min(1, Math.max(0, this.shown * this.pieces - index));
  }

  note({ share, spends }) {
    if (spends !== this.spends) {
      this.sweptAt = this.time;
      this.shown = share;
    } else if (share < this.share - EDGE) {
      for (let index = this.count(share); index < Math.ceil(this.share * this.pieces - EDGE); index++) this.falls[index] = this.time;
    }
    const had = this.count(this.share);
    for (let index = had; index < this.count(share); index++) this.pops[index] = this.time + (index - had) * STACK_BARS.popGap;
    this.share = share;
    this.spends = spends;
  }

  update(realDt, stacks) {
    this.time += realDt;
    if (stacks.share !== this.share || stacks.spends !== this.spends) this.note(stacks);
    this.noteTally(stacks.tally ?? 0);
    this.shown += (this.share - this.shown) * (1 - Math.exp(-FOLLOW * realDt));
    if (Math.abs(this.share - this.shown) < NEAR) this.shown = this.share;
    this.tight += ((this.full ? 1 : 0) - this.tight) * (1 - Math.exp(-SETTLE * realDt));
  }
}
