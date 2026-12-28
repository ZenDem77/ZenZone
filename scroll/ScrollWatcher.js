import { SCROLL_CHAPTERS, SCROLL_FLOW } from '../data/katana/scrollChapters.js';
import { PageWatcher } from './PageWatcher.js';

const PATH = ['duelist', 'blademaster', 'kensei'];
const BREATH = ['draw', 'dodge', 'perfect'];

export class ScrollWatcher extends PageWatcher {
  constructor(record) {
    super(record, { chapters: SCROLL_CHAPTERS, flow: SCROLL_FLOW });
    this.nightAt = -Infinity;
  }

  get steps() {
    return PATH;
  }

  onCombo() {
    this.trigger('combo');
    this.score('combo');
  }

  onMoon(phase) {
    if (phase >= 1) this.trigger('crescent');
    if (phase < 3) return;
    this.trigger('full');
    if (!this.lost) this.score('keptFull');
    this.lost = false;
  }

  onSense() {
    this.trigger('sensed');
  }

  onForeseen() {
    this.score('foreseen');
  }

  onDrift() {
    this.trigger('drifted');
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

  onDodge(type) {
    this.onFaced(type);
    this.score('dodge');
    this.join('dodge', BREATH, 'oneBreath');
  }

  onParry(perfect) {
    this.onFaced('gold');
    if (!perfect) return;
    this.score('perfect');
    this.join('perfect', BREATH, 'oneBreath');
  }

  onWound(type, lost) {
    this.onFaced(type);
    this.joinFight().hurt = true;
    if (lost === 0) return;
    this.lost = true;
    this.trigger('lost');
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
