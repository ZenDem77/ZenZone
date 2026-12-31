import { chapterOf, chaptersOf } from '../data/scrollChapters.js';

const list = (value) => (Array.isArray(value) ? value : []);

export class ScrollRecord {
  constructor(data = null, classId = 'katana') {
    const all = chaptersOf(classId);
    this.all = all;
    const known = (ids) => all.map(({ id }) => id).filter((id) => list(ids).includes(id));
    this.opened = known(data?.opened);
    this.read = known(data?.read).filter((id) => this.opened.includes(id));
    this.fresh = data?.fresh === true && this.unread.length > 0;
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

  get newest() {
    const unread = this.chapters.filter(({ id }) => !this.read.includes(id));
    const rank = Math.max(...unread.map((chapter) => chapter.rank));
    return unread.find((chapter) => chapter.rank === rank)?.id;
  }

  pages(id) {
    return ScrollRecord.chapter(id).pages.filter(({ secret }) => !secret || this.isDone(id));
  }

  renew(id) {
    if (!ScrollRecord.chapter(id).pages.some(({ secret }) => secret)) return false;
    this.read = this.read.filter((each) => each !== id);
    this.fresh = true;
    return true;
  }

  isOpen(id) {
    return this.opened.includes(id);
  }

  unlock(rank) {
    return this.all.filter((chapter) => chapter.rank <= rank).map(({ id }) => this.open(id)).some(Boolean);
  }

  open(id) {
    if (this.isOpen(id)) return false;
    this.opened.push(id);
    this.fresh = true;
    return true;
  }

  look() {
    const { fresh } = this;
    this.fresh = false;
    return fresh;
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
    return { opened: [...this.opened], read: [...this.read], fresh: this.fresh, goals: { ...this.goals } };
  }
}
