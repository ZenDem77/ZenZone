import { CONFIG } from '../data/config.js';

export class LevelSystem {
  static expToNext(level) {
    const { expBase, expExponent } = CONFIG.progression;
    return Math.round(expBase * level ** expExponent);
  }

  static isMaxLevel(player) {
    return player.level >= player.levelCap;
  }

  static addExp(player, amount) {
    if (LevelSystem.isMaxLevel(player)) return 0;
    player.exp += amount;
    let levelsGained = 0;
    while (!LevelSystem.isMaxLevel(player) && player.exp >= LevelSystem.expToNext(player.level)) {
      player.exp -= LevelSystem.expToNext(player.level);
      player.level++;
      player.unspentPoints += CONFIG.progression.pointsPerLevel;
      levelsGained++;
    }
    if (LevelSystem.isMaxLevel(player)) player.exp = 0;
    if (levelsGained > 0 && CONFIG.progression.fullHealOnLevelUp) player.heal(player.maxHp);
    return levelsGained;
  }
}
