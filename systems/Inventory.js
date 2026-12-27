import { getItem } from '../data/items.js';

export class Inventory {
  constructor(stacks = {}) {
    this.stacks = {};
    this.load(stacks);
  }

  count(id) {
    return this.stacks[id] ?? 0;
  }

  space(id) {
    const item = getItem(id);
    return item ? item.stackLimit - this.count(id) : 0;
  }

  static isLimited({ type }) {
    return type === 'usable' || type === 'totem';
  }

  add(id, amount = 1) {
    const added = Math.max(0, Math.min(amount, this.space(id)));
    if (added > 0) this.stacks[id] = this.count(id) + added;
    return added;
  }

  remove(id, amount = 1) {
    const removed = Math.max(0, Math.min(amount, this.count(id)));
    const left = this.count(id) - removed;
    if (left > 0) this.stacks[id] = left;
    else delete this.stacks[id];
    return removed;
  }

  entries() {
    return Object.entries(this.stacks).map(([id, count]) => ({ item: getItem(id), count }));
  }

  isEmpty() {
    return Object.keys(this.stacks).length === 0;
  }

  serialize() {
    return { ...this.stacks };
  }

  load(stacks) {
    this.stacks = {};
    if (!stacks || typeof stacks !== 'object') return;
    for (const [id, count] of Object.entries(stacks)) {
      if (Number.isInteger(count) && count > 0) this.add(id, count);
    }
  }
}
