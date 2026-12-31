import { daggerPages } from '../data/skillPages/dagger.js';
import { katanaPages } from '../data/skillPages/katana.js';
import { magePages } from '../data/skillPages/mage.js';
import { meleePages } from '../data/skillPages/melee.js';
import { rangedPages } from '../data/skillPages/ranged.js';
import { scythePages } from '../data/skillPages/scythe.js';
import { summonPages } from '../data/skillPages/summon.js';
import { ClassSystem } from './ClassSystem.js';

const PAGES = { melee: meleePages, ranged: rangedPages, summon: summonPages, mage: magePages, katana: katanaPages, scythe: scythePages, dagger: daggerPages };
const LINK = /\[\[([^\]|]+)\|([^\]]+)\]\]/g;

export class SkillPages {
  static kit(player) {
    const { classDef, path } = player;
    const stages = ClassSystem.stages(classDef, path);
    return {
      player,
      classDef,
      stages,
      attackSpeed: player.stat('attackSpeed'),
      heavy: player.heavy.settings,
      passive: player.passive?.settings ?? null,
      skill: player.pathSkill?.settings ?? null,
      ultimate: player.ultimate?.settings ?? null,
      extras: Object.assign({}, ...stages.map(({ extras }) => extras ?? {})),
    };
  }

  static of(player) {
    const minors = ClassSystem.minors(player.classDef, player.path).slice(0, player.minorRank);
    const pages = PAGES[player.classDef.id](SkillPages.kit(player)).filter(Boolean).map((page) => ({ ...page, parts: page.parts.filter(Boolean) }));
    const known = new Set(pages.flatMap(({ slot, parts }) => parts.map(({ id }) => `${slot}/${id}`)));
    return pages.map((page) => ({ ...page, parts: page.parts.map((part) => SkillPages.part(part, minors, known)) }));
  }

  static part({ text, secret, notes = [], rows, ...part }, minors, known) {
    const link = (entry) => SkillPages.unlink(entry, known);
    return {
      ...part,
      text: link(text),
      secret: secret && { ...secret, text: link(secret.text) },
      notes: notes.filter(Boolean).map((note) => link(typeof note === 'string' ? { standard: note, simple: note } : note)),
      rows: rows.filter(Boolean).map(([label, value, { from, secret: hidden = false } = {}]) => ({ label, value: String(value), secret: hidden, improved: SkillPages.improvedBy(from, minors) })),
    };
  }

  static unlink(entry, known) {
    return Object.fromEntries(Object.entries(entry).map(([key, value]) => [key, typeof value === 'string' ? value.replace(LINK, (match, label, target) => (known.has(target) ? match : label)) : SkillPages.unlink(value, known)]));
  }

  static improvedBy(from, minors) {
    if (!from) return null;
    const [target, field] = from.split('.');
    return minors.findLast((minor) => minor.target === target && field in minor.changes)?.name ?? null;
  }

  static mark(slot, { id, rows }) {
    return [slot, id, rows.length, ...rows.map(({ improved }) => improved).filter(Boolean)].join('/');
  }
}
