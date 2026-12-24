import { MENDING } from '../data/companion.js';
import { CONFIG } from '../data/config.js';
import { CLASS_CRYSTAL } from '../data/items.js';

export class MendingSystem {
  static crystalsNeeded(player) {
    const { levels, cost } = CONFIG.classUpgrades;
    const upgrades = levels.length - (CONFIG.classUpgrades.final ? 1 : 0);
    return Math.max(0, upgrades - player.path.length) * cost;
  }

  static state(run, player) {
    if (run.companion.mended) return 'whole';
    if (!run.story.ended) return 'cracked';
    const held = player.inventory.count(CLASS_CRYSTAL.id);
    if (held < MENDING.cost) return 'none';
    return held - MENDING.cost < MendingSystem.crystalsNeeded(player) ? 'needed' : 'ready';
  }

  static mend(run, player) {
    if (MendingSystem.state(run, player) !== 'ready') return false;
    player.inventory.remove(CLASS_CRYSTAL.id, MENDING.cost);
    run.companion.mended = true;
    return true;
  }
}
