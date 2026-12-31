import { SkillPages } from './SkillPages.js';

export class SkillNews {
  static runs = new WeakMap();

  static marks(player) {
    return SkillPages.of(player).flatMap(({ slot, parts }) => parts.map((part) => SkillPages.mark(slot, part)));
  }

  static seen(run, player) {
    if (!SkillNews.runs.has(run)) SkillNews.runs.set(run, { read: new Set(SkillNews.marks(player)), key: null, marks: [] });
    return SkillNews.runs.get(run);
  }

  static has(run, player, slot, part) {
    return !SkillNews.seen(run, player).read.has(SkillPages.mark(slot, part));
  }

  static any(run, player) {
    const seen = SkillNews.seen(run, player);
    const key = `${player.classDef.id}/${player.path.join('/')}/${player.minorRank}`;
    if (seen.key !== key) Object.assign(seen, { key, marks: SkillNews.marks(player) });
    return seen.marks.some((mark) => !seen.read.has(mark));
  }

  static read(run, player, slot, part) {
    SkillNews.seen(run, player).read.add(SkillPages.mark(slot, part));
  }
}
