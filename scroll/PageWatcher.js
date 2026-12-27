const FACED = ['red', 'gold'];

export class PageWatcher {
  constructor(record, { chapters, flow }) {
    this.record = record;
    this.chapters = chapters;
    this.flow = flow;
    this.changed = false;
    this.marks = [];
    this.clock = -Infinity;
    this.nextAt = -Infinity;
    this.lost = false;
    this.mastered = false;
    this.startFight(-Infinity);
  }

  get steps() {
    return [];
  }

  startFight(until) {
    this.fight = { until, hurt: false, told: false };
  }

  joinFight() {
    const until = this.clock + this.flow.fightEnds;
    if (this.clock > this.fight.until) this.startFight(until);
    this.fight.until = Math.max(this.fight.until, until);
    return this.fight;
  }

  takeChange() {
    const { changed } = this;
    this.changed = false;
    return changed;
  }

  onFaced(type) {
    if (FACED.includes(type)) this.trigger(type);
  }

  join(step, needed, event) {
    const fight = this.joinFight();
    fight[step] = true;
    if (fight.told || !needed.every((each) => fight[each]) || !this.mastered) return;
    fight.told = true;
    if (!fight.hurt) this.score(event);
    this.trigger(event);
  }

  trigger(opens) {
    for (const chapter of this.chapters) if (chapter.opens === opens && this.record.wait(chapter.id)) this.changed = true;
  }

  score(event) {
    this.chapters.filter(({ goal }) => goal.event === event).forEach(({ id }) => this.count(id));
  }

  count(id) {
    if (!this.record.count(id)) return;
    this.changed = true;
    if (this.record.isDone(id)) this.marks.push(id);
  }

  update(clock, { path, lastCombatAt }) {
    const { steps } = this;
    this.clock = clock;
    if (clock > this.fight.until) this.startFight(clock);
    this.fight.until = Math.max(this.fight.until, lastCombatAt + this.flow.fightEnds);
    this.mastered = path.length >= steps.length;
    steps.slice(0, path.length).forEach((step) => this.trigger(step));
    const marks = this.marks.splice(0).map((id) => ({ id, page: false }));
    const next = clock >= this.nextAt ? this.nextChapter() : null;
    if (!next) return marks;
    this.nextAt = clock + this.flow.gap;
    this.record.open(next);
    this.changed = true;
    return [...marks, { id: next, page: true }];
  }

  nextChapter() {
    const { waiting, opened } = this.record;
    const { firstChapter } = this.flow;
    if (opened.length > 0) return waiting[0] ?? null;
    return waiting.includes(firstChapter) ? firstChapter : null;
  }
}
