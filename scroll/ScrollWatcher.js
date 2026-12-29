import { SCROLL_CHAPTERS, SCROLL_FLOW } from '../data/katana/scrollChapters.js';
import { PageWatcher } from './PageWatcher.js';

const BREATH = ['draw', 'dodge', 'perfect'];

export class ScrollWatcher extends PageWatcher {
  constructor(record) {
    super(record, { chapters: SCROLL_CHAPTERS, flow: SCROLL_FLOW });
    this.nightAt = -Infinity;
  }

  onCombo() {
    this.score('combo');
  }

  onMoon(phase) {
    if (phase < 3) return;
    if (!this.lost) this.score('keptFull');
    this.lost = false;
  }

  onForeseen() {
    this.score('foreseen');
  }

  onFirstStrike() {
    this.score('firstStrike');
  }

  onDraw(phase, hits, clock, drifted = false) {
    this.lost = false;
    if (drifted && hits > 0) this.score('drawAfterPetal');
    if (hits > 0) SCROLL_CHAPTERS.filter(({ goal }) => goal.event === 'draw' && phase >= goal.phase).forEach(({ id }) => this.count(id));
    if (phase < 3) return;
    if (clock - this.nightAt <= SCROLL_FLOW.nightWindow) this.score('afterNight');
    if (hits > 0) this.join('draw', BREATH, 'oneBreath');
  }

  onDodge() {
    this.score('dodge');
    this.join('dodge', BREATH, 'oneBreath');
  }

  onParry(perfect) {
    if (!perfect) return;
    this.score('perfect');
    this.join('perfect', BREATH, 'oneBreath');
  }

  onWound(type, lost) {
    this.joinFight().hurt = true;
    if (lost > 0) this.lost = true;
  }

  onThreads(stacks, most) {
    if (stacks >= most) this.score('threads');
  }

  onSlip() {
    this.score('slip');
  }

  onPhrase() {
    this.score('phrase');
  }

  onNight(clock) {
    this.nightAt = clock;
  }
}
