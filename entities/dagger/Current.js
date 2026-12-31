import { CURRENT } from '../../data/dagger/current.js';

const EDGE = 1e-6;

export class Current {
  constructor() {
    this.share = 0;
    this.spends = 0;
  }

  get phase() {
    return Math.floor(this.share * CURRENT.links + EDGE);
  }

  get full() {
    return this.phase === CURRENT.links;
  }

  set(share) {
    const kept = Math.min(1, Math.max(0, Number.isFinite(share) ? share : 0));
    this.share = 1 - kept < EDGE ? 1 : kept;
  }

  reset() {
    this.share = 0;
  }

  gain(kind, { shackled = false } = {}) {
    const faster = shackled && !CURRENT.steady.includes(kind) ? CURRENT.shackled : 1;
    return this.add(CURRENT.gains[kind] * faster);
  }

  fill() {
    return this.add(1);
  }

  addLinks(count) {
    return this.add(count / CURRENT.links);
  }

  add(share) {
    const { phase } = this;
    this.set(this.share + share);
    return this.phase - phase;
  }

  spend(links) {
    if (links > 0 && this.share > 0) this.spends++;
    this.set(this.share - links / CURRENT.links);
  }
}
