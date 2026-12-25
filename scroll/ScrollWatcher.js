import { SCROLL_CHAPTERS, SCROLL_FLOW } from '../data/katana/scrollChapters.js';

const FACED = ['red', 'gold'];
const PATH = ['duelist', 'blademaster', 'kensei'];

export class ScrollWatcher {
  constructor(record) {
    this.record = record;
    this.changed = false;
    this.marks = [];
    this.clock = -Infinity;
    this.nextAt = -Infinity;
    this.nightAt = -Infinity;
    this.lost = false;
    this.mastered = false;
    this.startFight(-Infinity);
  }

  startFight(until) {
    this.fight = { until, draw: false, dodge: false, perfect: false, hurt: false, told: false };
  }

  joinFight() {
    const until = this.clock + SCROLL_FLOW.fightEnds;
    if (this.clock > this.fight.until) this.startFight(until);
    this.fight.until = Math.max(this.fight.until, until);
    return this.fight;
  }

  takeChange() {
    const { changed } = this;
    this.changed = false;
    return changed;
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
    if (hits > 0) this.join('draw');
  }

  onDodge(type) {
    this.onFaced(type);
    this.score('dodge');
    this.join('dodge');
  }

  onParry(perfect) {
    this.onFaced('gold');
    if (!perfect) return;
    this.score('perfect');
    this.join('perfect');
  }

  onFaced(type) {
    if (FACED.includes(type)) this.trigger(type);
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

  onNight(clock) {
    this.nightAt = clock;
  }

  join(step) {
    const fight = this.joinFight();
    fight[step] = true;
    if (fight.told || !fight.draw || !fight.dodge || !fight.perfect || !this.mastered) return;
    fight.told = true;
    if (!fight.hurt) this.score('oneBreath');
    this.trigger('oneBreath');
  }

  trigger(opens) {
    for (const chapter of SCROLL_CHAPTERS) if (chapter.opens === opens && this.record.wait(chapter.id)) this.changed = true;
  }

  score(event) {
    SCROLL_CHAPTERS.filter(({ goal }) => goal.event === event).forEach(({ id }) => this.count(id));
  }

  count(id) {
    if (!this.record.count(id)) return;
    this.changed = true;
    if (this.record.isDone(id)) this.marks.push(id);
  }

  update(clock, { path, lastCombatAt }) {
    this.clock = clock;
    if (clock > this.fight.until) this.startFight(clock);
    this.fight.until = Math.max(this.fight.until, lastCombatAt + SCROLL_FLOW.fightEnds);
    this.mastered = path.length >= PATH.length;
    PATH.slice(0, path.length).forEach((step) => this.trigger(step));
    const marks = this.marks.splice(0).map((id) => ({ id, page: false }));
    const next = clock >= this.nextAt ? this.nextChapter() : null;
    if (!next) return marks;
    this.nextAt = clock + SCROLL_FLOW.gap;
    this.record.open(next);
    this.changed = true;
    return [...marks, { id: next, page: true }];
  }

  nextChapter() {
    const { waiting, opened } = this.record;
    const { firstChapter } = SCROLL_FLOW;
    if (opened.length > 0) return waiting[0] ?? null;
    return waiting.includes(firstChapter) ? firstChapter : null;
  }
}
