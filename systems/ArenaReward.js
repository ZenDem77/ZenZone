import { getItem } from '../data/items.js';

export class ArenaReward {
  static item({ reward }) {
    return reward ? getItem(reward) : null;
  }

  static complete({ id }, arena) {
    return arena.record(id).stars.every(Boolean);
  }

  static state(entry, arena) {
    if (!ArenaReward.item(entry)) return null;
    if (arena.record(entry.id).rewarded) return 'given';
    return ArenaReward.complete(entry, arena) ? 'waiting' : 'open';
  }

  static claim(entry, { arena, player }) {
    const item = ArenaReward.item(entry);
    if (arena.record(entry.id).rewarded || !ArenaReward.complete(entry, arena)) return null;
    if (item && player.inventory.add(item.id) === 0) return 'full';
    arena.noteReward(entry.id);
    return item ? 'given' : null;
  }
}
