import { CURRENT } from '../data/dagger/current.js';
import { DAGGER_CHAPTERS, DAGGER_FLOW } from '../data/dagger/scrollChapters.js';
import { PageWatcher } from './PageWatcher.js';

export class LinkWatcher extends PageWatcher {
  constructor(record) {
    super(record, { chapters: DAGGER_CHAPTERS, flow: DAGGER_FLOW });
    this.inside = null;
    this.spent = false;
  }

  onLast() {
    this.score('last');
  }

  onShadow(links) {
    if (links > 0) this.score('shadowLink');
  }

  onLinks(phase) {
    if (phase < CURRENT.links) return;
    this.score('full');
    this.spent = false;
  }

  onBolt(phase) {
    if (phase < CURRENT.links) return;
    this.score('black');
    this.spent = true;
  }

  onFollow(perfect) {
    if (perfect) this.score('perfectFollow');
  }

  onFooled() {
    this.score('fooled');
  }

  onSnap(late) {
    if (late) this.score('late');
  }

  onCarry() {
    this.score('carried');
  }

  onWireRun() {
    this.score('wireRun');
  }

  onMissed() {
    this.score('missed');
  }

  onPlace() {
    this.inside = { black: this.spent };
    this.spent = false;
  }

  onRow() {
    this.score('row');
  }

  onLastLink(rows) {
    if (rows > 0) this.score('strongLink');
    if (this.inside?.black && rows >= this.flow.rows) this.score('order');
    this.inside = null;
  }
}
