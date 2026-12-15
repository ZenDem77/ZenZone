import { CONFIG } from '../data/config.js';

export class StatSystem {
  static definition(key) {
    return CONFIG.stats.find((stat) => stat.key === key);
  }

  static pointsIn(player, key) {
    return player.statPoints[key] ?? 0;
  }

  static isCapped(player, key) {
    return StatSystem.pointsIn(player, key) >= StatSystem.definition(key).cap;
  }

  static canAllocate(player, key) {
    return player.unspentPoints > 0 && !StatSystem.isCapped(player, key);
  }

  static allocate(player, key) {
    if (!StatSystem.canAllocate(player, key)) return false;
    const previousMaxHp = player.maxHp;
    player.statPoints[key] = StatSystem.pointsIn(player, key) + 1;
    player.unspentPoints--;
    player.hp += player.maxHp - previousMaxHp;
    return true;
  }
}
