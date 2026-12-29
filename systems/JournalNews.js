import { JOURNAL_TABS } from '../data/characterTabs.js';
import { MemoriesTab } from '../ui/character/MemoriesTab.js';
import { BookPages } from './BookPages.js';

const MARKS = {
  inventory: (run, player) => player.inventory.entries().filter(({ item }) => item.type !== 'material').map(({ item }) => item.id),
  quests: ({ quests }) => quests.active.filter(({ done }) => done).map(({ id }) => id),
  companion: ({ companion, keepsakes }) => [`bond-${companion.rank}`, ...keepsakes, ...(companion.mended ? ['mended'] : [])],
  titles: ({ titles }) => titles.earned,
  memories: (run) => MemoriesTab.known(run),
};

const FORGETS = ['quests'];

export class JournalNews {
  static runs = new WeakMap();

  static marks(id, run, player) {
    return BookPages.isOpen({ id }, run, player) ? ['open', ...MARKS[id](run, player)] : [];
  }

  static seen(run, player) {
    if (!JournalNews.runs.has(run)) JournalNews.runs.set(run, Object.fromEntries(JOURNAL_TABS.map(({ id }) => [id, new Set(JournalNews.marks(id, run, player))])));
    return JournalNews.runs.get(run);
  }

  static has(id, run, player) {
    const seen = JournalNews.seen(run, player);
    const marks = JournalNews.marks(id, run, player);
    if (FORGETS.includes(id)) seen[id] = new Set([...seen[id]].filter((mark) => marks.includes(mark)));
    return marks.some((mark) => !seen[id].has(mark));
  }

  static any(run, player) {
    return JOURNAL_TABS.some(({ id }) => JournalNews.has(id, run, player));
  }

  static read(id, run, player) {
    const seen = JournalNews.seen(run, player);
    JournalNews.marks(id, run, player).forEach((mark) => seen[id].add(mark));
  }
}
