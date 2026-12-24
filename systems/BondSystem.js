import { HELP } from '../data/companion.js';
import { COMPANION_TEXT } from '../data/companionText.js';
import { CONFIG } from '../data/config.js';
import { KEEPSAKE_IDS } from '../data/keepsakes.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class BondSystem {
  static credit({ companion, discoveries, quests, bossesDefeated }) {
    discoveries.waypoints.forEach((id) => companion.add('waypoint', id));
    for (let count = 0; count < quests.completed; count++) companion.add('quest');
    bossesDefeated.forEach((difficulty) => companion.add('zen', difficulty));
  }

  static keep(run, id) {
    if (!KEEPSAKE_IDS.includes(id) || run.keepsakes.includes(id)) return false;
    run.keepsakes.push(id);
    run.companion.add('keepsake', id);
    return true;
  }

  static reachBonus(run) {
    return 1 + run.titles.total('companion');
  }

  static pickupRange(run) {
    const { magnetRadius } = CONFIG.itemDrops;
    if (!run?.companion.found) return magnetRadius;
    return HELP.pickup[run.companion.rank] * BondSystem.reachBonus(run);
  }

  static pointRange(run) {
    return run.companion.found ? HELP.point[run.companion.rank] * BondSystem.reachBonus(run) : 0;
  }

  static campfireShare({ companion }) {
    return companion.found ? HELP.campfire.ranks[companion.rank] : HELP.campfire.base;
  }

  static nameOf({ companion }, simple) {
    return TutorialText.pick(companion.named ? COMPANION_TEXT.name : COMPANION_TEXT.unnamed, simple);
  }

  static trueEndingReady(run) {
    return run.companion.named && run.quests.finished.includes('echoes');
  }
}
