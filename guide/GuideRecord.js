export class GuideRecord {
  constructor({ seen = [], skipped = false, offerSkip = false } = {}) {
    this.seen = new Set(seen);
    this.skipped = skipped;
    this.offerSkip = offerSkip;
  }

  static fresh(offerSkip) {
    return new GuideRecord({ offerSkip });
  }

  static completed() {
    return new GuideRecord({ skipped: true });
  }

  has(id) {
    return this.skipped || this.seen.has(id);
  }

  markSeen(id) {
    this.seen.add(id);
  }

  skipAll() {
    this.skipped = true;
  }

  serialize() {
    return { seen: [...this.seen], skipped: this.skipped, offerSkip: this.offerSkip };
  }
}
