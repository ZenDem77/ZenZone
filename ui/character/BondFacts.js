import { BOND, HELP } from '../../data/companion.js';
import { COMPANION_TEXT } from '../../data/companionText.js';
import { BondSystem } from '../../systems/BondSystem.js';
import { TutorialText } from '../../tutorial/TutorialText.js';

export class BondFacts {
  static bond(run, simple) {
    const { companion } = run;
    const pick = (entry, values) => TutorialText.pick(entry, simple, values);
    const next = BOND.ranks[companion.rank + 1];
    const from = BOND.ranks[companion.rank].at;
    const points = () => pick(COMPANION_TEXT.points, { progress: companion.points, goal: next.at, bond: pick(COMPANION_TEXT.ranks[next.id]) });
    return {
      title: BondSystem.nameOf(run, simple),
      bond: pick(COMPANION_TEXT.ranks[BOND.ranks[companion.rank].id]),
      share: next ? Math.min(1, (companion.points - from) / (next.at - from)) : 1,
      note: !next ? pick(COMPANION_TEXT.full) : companion.points >= next.at ? pick(COMPANION_TEXT.waiting) : points(),
    };
  }

  static help(run, simple) {
    const values = { pickup: Math.round(BondSystem.pickupRange(run)), campfirePct: Math.round(HELP.campfire.ranks[run.companion.rank] * 100) };
    return Object.values(COMPANION_TEXT.help).map((entry) => TutorialText.pick(entry, simple, values));
  }
}
