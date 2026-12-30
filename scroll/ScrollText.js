import { KATANA_BOOK } from '../data/katana/book.js';
import { bookOf } from '../data/scrollBooks.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class ScrollText {
  static values(player, extra = {}) {
    return { ...bookOf(player.classDef.id).notes.values(player), ...extra };
  }

  static pick(entry, player, simple, extra = {}) {
    return TutorialText.pick(entry, simple, ScrollText.values(player, extra));
  }

  static named(id, simple, book = KATANA_BOOK) {
    return TutorialText.pick(book.text[id], simple);
  }

  static title({ title }, simple) {
    return TutorialText.pick(title, simple);
  }

  static slipTime(player) {
    return bookOf(player.classDef.id).notes.slipTime?.(player) ?? 0;
  }

  static extras({ id, extra }, player, record = null) {
    if (!extra) return [];
    const owned = ClassSystem.minors(player.classDef, player.path).slice(0, player.minorRank).map(({ name }) => name);
    return [extra].flat().filter(({ minor, secret }) => owned.includes(minor) && !(secret && record && !record.isDone(id))).map(({ text }) => text);
  }

  static goal({ goal }, player, simple) {
    return ScrollText.pick(goal.text, player, simple, { count: goal.count });
  }
}
