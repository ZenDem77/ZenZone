import { getItem } from '../data/items.js';
import { QUESTS } from '../data/quests.js';
import { ITEM_DROPS } from '../data/usableItems.js';
import { DropSystem } from './DropSystem.js';

export class QuestGifts {
  static list(id) {
    const usual = getItem(ITEM_DROPS.quests[QUESTS[id].type]);
    const gift = ITEM_DROPS.gifts[id];
    const own = gift && { name: gift.name ?? getItem(gift.sure).name, count: gift.count ?? 1 };
    return [usual && { name: usual.name, count: 1 }, own].filter(Boolean);
  }

  static drop(id, point, world) {
    const { drops, game } = world;
    const usual = ITEM_DROPS.quests[QUESTS[id].type];
    const gift = ITEM_DROPS.gifts[id];
    if (usual) drops.give(usual, point, game.run);
    if (gift) drops.give(gift.sure ?? DropSystem.pickOne(gift.pick), point, game.run, gift.count ?? 1);
  }
}
