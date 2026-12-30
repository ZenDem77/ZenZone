import { CONFIG } from '../data/config.js';
import { DAGGER_FOLLOW } from '../data/dagger/combat.js';
import { DOMAIN_CUTS, DOMAIN_ROWS } from '../data/dagger/domain.js';
import { DAGGER_FINAL } from '../data/dagger/final.js';
import { WholeNumber } from '../systems/WholeNumber.js';

const LETTERS = { click: 'L', skill: 'E' };

export class LinkTotals {
  static level(rank) {
    const { levels, final } = CONFIG.classUpgrades;
    return rank === 0 ? 1 : levels[rank - 1] ?? final.level;
  }

  static of({ keys }, player) {
    const row = DOMAIN_ROWS.find((each) => each.keys === keys.map((key) => LETTERS[key]).join(''));
    if (!row) return DAGGER_FOLLOW.throw.multiplier + DAGGER_FOLLOW.perfect;
    const { bonus } = player.ultimate?.settings ?? DAGGER_FINAL.ultimate;
    const { multiplier, shadow } = DOMAIN_CUTS;
    return ((keys.length - 1) * multiplier * (1 + shadow) + row.multiplier) * (1 + bonus);
  }

  static shown(row, player) {
    return WholeNumber.percent(LinkTotals.of(row, player));
  }
}
