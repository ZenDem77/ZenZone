import { chapterOf, chaptersOf } from '../data/scrollChapters.js';

const list = (value) => (Array.isArray(value) ? value : []);

export class ScrollRecord {
  constructor(data = null, classId = 'katana') {
    const all = chaptersOf(classId);
    this.all = all;
    const known = (ids) => all.map(({ id }) => id).filter((id) => list(ids).includes(id));
    this.opened = known(data?.opened);
    this.read = known(data?.read).filter((id) => this.opened.includes(id));
    this.waiting = known(data?.waiting).filter((id) => !this.opened.includes(id));
    this.goals = Object.fromEntries(all.map(({ id, goal }) => [id, ScrollRecord.clean(data?.goals?.[id], goal.count)]));
  }

  static clean(value, most) {
    return Number.isInteger(value) && value > 0 ? Math.min(value, most) : 0;
  }

  static chapter(id) {
    return chapterOf(id);
  }

  get chapters() {
    return this.all.filter(({ id }) => this.opened.includes(id));
  }

  get unread() {
    return this.opened.filter((id) => !this.read.includes(id));
  }

  isOpen(id) {
    return this.opened.includes(id);
  }

  wait(id) {
    if (this.isOpen(id) || this.waiting.includes(id)) return false;
    this.waiting.push(id);
    return true;
  }

  open(id) {
    this.waiting = this.waiting.filter((other) => other !== id);
    if (this.isOpen(id)) return false;
    this.opened.push(id);
    return true;
  }

  markRead(id) {
    if (!this.isOpen(id) || this.read.includes(id)) return false;
    this.read.push(id);
    return true;
  }

  isDone(id) {
    return this.goals[id] >= ScrollRecord.chapter(id).goal.count;
  }

  count(id) {
    if (!this.isOpen(id) || this.isDone(id)) return false;
    this.goals[id]++;
    return true;
  }

  serialize() {
    return { opened: [...this.opened], read: [...this.read], waiting: [...this.waiting], goals: { ...this.goals } };
  }
}
