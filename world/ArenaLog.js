import { CLASSES } from '../data/classes.js';

const STARS = 3;
const RULES = 2;
const amount = (value) => (Number.isFinite(value) && value > 0 ? value : 0);

export class ArenaLog {
  constructor(data = null) {
    this.seen = data?.seen === true;
    this.visited = data?.visited === true;
    const { bosses } = data ?? {};
    const entries = bosses && typeof bosses === 'object' && !Array.isArray(bosses) ? Object.entries(bosses) : [];
    const kept = data?.rules === RULES ? {} : { stars: [], rewarded: false };
    this.bosses = new Map(entries.map(([id, record]) => [id, ArenaLog.clean({ ...record, ...kept })]));
  }

  static clean(record) {
    const stars = Array.isArray(record?.stars) ? record.stars : [];
    return {
      stars: Array.from({ length: STARS }, (_, index) => stars[index] === true),
      time: amount(record?.time) || null,
      stun: amount(record?.stun),
      rewarded: record?.rewarded === true,
      by: ArenaLog.cleanBy(record?.by),
    };
  }

  static cleanBy(by) {
    const { classId, level, date } = by ?? {};
    const known = CLASSES.some(({ id }) => id === classId) && Number.isInteger(level) && level > 0 && /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(date);
    return known ? { classId, level, date } : null;
  }

  record(id) {
    return this.bosses.get(id) ?? ArenaLog.clean(null);
  }

  change(id, values) {
    this.bosses.set(id, { ...this.record(id), ...values });
  }

  noteWin(id, { time, stars, by = null }) {
    const before = this.record(id);
    const bestTime = before.time === null || time < before.time;
    const newStars = stars.flatMap((earned, index) => (earned && !before.stars[index] ? [index] : []));
    this.change(id, { ...(bestTime ? { time, by } : {}), stars: before.stars.map((had, index) => had || stars[index] === true) });
    return { newStars, bestTime };
  }

  noteReward(id) {
    this.change(id, { rewarded: true });
  }

  noteStun(id, damage) {
    if (!(damage > this.record(id).stun)) return false;
    this.change(id, { stun: damage });
    return true;
  }

  serialize() {
    return { rules: RULES, seen: this.seen, visited: this.visited, bosses: Object.fromEntries([...this.bosses].map(([id, record]) => [id, { ...record, stars: [...record.stars] }])) };
  }
}
