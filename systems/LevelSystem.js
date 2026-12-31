import { CONFIG } from '../data/config.js';
import { CheckpointSystem } from './CheckpointSystem.js';
import { LevelPlanner } from './LevelPlanner.js';

export class LevelSystem {
  static levelCost(level) {
    return LevelPlanner.levelCost(level);
  }

  static canAffordLevel(player) {
    return !LevelSystem.isMaxLevel(player) && LevelPlanner.highestReachable(player) > player.level;
  }

  static levelLock(player, world, clock) {
    if (LevelSystem.isMaxLevel(player)) return { reason: 'max', label: 'Max level' };
    return LevelSystem.battleLock(player, world, clock);
  }

  static battleLock(player, world, clock) {
    if (world?.blocksLeveling) return { reason: 'boss', label: 'Not in the boss room' };
    const { combatGrace, combatStates } = CONFIG.leveling;
    const remaining = combatGrace - (clock - player.lastCombatAt);
    if (remaining > 0) return { reason: 'combat', label: `In combat (${remaining.toFixed(1)}s)` };
    const engaged = (world?.enemies ?? []).some((enemy) => enemy.alive && combatStates.includes(enemy.state));
    if (engaged) return { reason: 'combat', label: 'In combat' };
    return null;
  }

  static owns(player, materials) {
    return Object.entries(materials).every(([id, count]) => Number.isInteger(count) && count >= 0 && player.inventory.count(id) >= count);
  }

  static levelUpWith(player, materials) {
    if (LevelSystem.isMaxLevel(player) || !LevelSystem.owns(player, materials)) return 0;
    const result = LevelPlanner.outcome(player, materials);
    if (result.level <= player.level) return 0;
    const startLevel = player.level;
    const { maxHp } = player;
    Object.entries(materials).forEach(([id, count]) => player.inventory.remove(id, count));
    Object.entries(result.refund).forEach(([id, count]) => player.inventory.add(id, count));
    while (player.level < result.level) {
      player.level++;
      player.levelProgress = player.level === result.level ? result.progress : 0;
      CheckpointSystem.levelReached(player);
    }
    player.heal(Math.max(0, player.maxHp - maxHp));
    return player.level - startLevel;
  }

  static levelUpFully(player) {
    return LevelSystem.levelUpWith(player, LevelPlanner.plan(player, LevelPlanner.highestReachable(player)).materials);
  }

  static isMaxLevel(player) {
    return player.level >= player.levelCap;
  }
}
