import { CLASS_CRYSTAL } from '../data/items.js';
import { MemoriesTab } from '../ui/character/MemoriesTab.js';

const OPENS = {
  class: (run, player) => run.difficulty >= 2 || player.path.length > 0 || player.inventory.count(CLASS_CRYSTAL.id) > 0,
  titles: (run) => run.difficulty >= 2 || run.titles.earned.length > 0,
  companion: (run) => run.companion.found,
  scroll: (run, player) => player.classDef.ownGuide === true && run.scroll.opened.length > 0,
  quests: (run) => run.difficulty >= 3,
  memories: (run) => run.difficulty >= 3 || MemoriesTab.any(run),
};

export class BookPages {
  static isOpen({ id, always = false }, run, player) {
    return always || !OPENS[id] || OPENS[id](run, player);
  }
}
