export class PageWatcher {
  constructor(record, { chapters, flow }) {
    this.record = record;
    this.chapters = chapters;
    this.flow = flow;
    this.changed = false;
    this.marks = [];
    this.clock = -Infinity;
    this.news = [];
    this.newsAt = -Infinity;
    this.lost = false;
    this.startFight(-Infinity);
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

  join(step, needed, event) {
    const fight = this.joinFight();
    fight[step] = true;
    if (fight.told || !needed.every((each) => fight[each])) return;
    fight.told = true;
    if (!fight.hurt) this.score(event);
  }

  unlock({ path }) {
    const first = this.record.opened.length === 0;
    if (!this.record.unlock(path.length)) return;
    this.changed = true;
    if (first) this.newsAt = this.clock + this.flow.found;
    this.news = [{ page: true, first }];
  }

  score(event) {
    this.chapters.filter(({ goal }) => goal.event === event).forEach(({ id }) => this.count(id));
  }

  count(id) {
    if (!this.record.count(id)) return;
    this.changed = true;
    if (!this.record.isDone(id)) return;
    if (this.record.renew(id)) this.news = [{ page: true, first: false }];
    else this.marks.push(id);
  }

  update(clock, player) {
    this.clock = clock;
    if (clock > this.fight.until) this.startFight(clock);
    this.fight.until = Math.max(this.fight.until, player.lastCombatAt + this.flow.fightEnds);
    this.unlock(player);
    const marks = this.marks.splice(0).map((id) => ({ id, page: false }));
    return clock >= this.newsAt ? [...marks, ...this.news.splice(0).filter(() => this.record.fresh)] : marks;
  }
}
