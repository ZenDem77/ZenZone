import { CONFIG } from '../data/config.js';
import { TOTEM } from '../data/items.js';
import { Inventory } from './Inventory.js';

export class CheckpointSystem {
  static rule(difficulty) {
    const rules = CONFIG.progression.checkpointRules;
    return rules[Math.min(Math.max(difficulty, 1), rules.length) - 1];
  }

  static isCheckpointLevel(level, difficulty) {
    const rule = CheckpointSystem.rule(difficulty);
    if (rule.type === 'atDeath') return true;
    if (rule.type === 'offsets') return rule.offsets.includes(((level - 1) % rule.period) + 1);
    return level % rule.interval === 0;
  }

  static highestCheckpointLevel(level, difficulty) {
    for (let candidate = level; candidate > 1; candidate--) {
      if (CheckpointSystem.isCheckpointLevel(candidate, difficulty)) return candidate;
    }
    return 1;
  }

  static keepsEverything(difficulty) {
    return CheckpointSystem.rule(difficulty).type === 'atDeath';
  }

  static nextCheckpointLevel(player) {
    for (let candidate = player.level + 1; candidate <= player.levelCap; candidate++) {
      if (CheckpointSystem.isCheckpointLevel(candidate, player.difficulty)) return candidate;
    }
    return null;
  }

  static floorLevel(player) {
    const { checkpoint } = player;
    if (checkpoint && checkpoint.level <= player.level) return checkpoint.level;
    return CheckpointSystem.highestCheckpointLevel(player.level, player.difficulty);
  }

  static reviveLevel(player) {
    if (CheckpointSystem.keepsEverything(player.difficulty)) return player.level;
    const loss = CheckpointSystem.rule(player.difficulty).deathLevelLoss;
    return Math.max(CheckpointSystem.floorLevel(player), player.level - loss);
  }

  static atRisk(player) {
    if (CheckpointSystem.keepsEverything(player.difficulty)) return null;
    const level = CheckpointSystem.reviveLevel(player);
    return { levels: player.level - level, toLevel: level, floor: CheckpointSystem.floorLevel(player) };
  }

  static totemHolds(player) {
    return player.inventory.count(TOTEM.id) > 0 && CheckpointSystem.reviveLevel(player) < player.level;
  }

  static snapshot(player) {
    return { level: player.level, levelProgress: player.levelProgress, inventory: player.inventory.serialize() };
  }

  static levelReached(player) {
    if (CheckpointSystem.isCheckpointLevel(player.level, player.difficulty)) player.checkpoint = CheckpointSystem.snapshot(player);
  }

  static recordEntry(player) {
    player.checkpoint = CheckpointSystem.snapshot(player);
    return player.checkpoint;
  }

  static reviveState(player) {
    if (CheckpointSystem.keepsEverything(player.difficulty)) return CheckpointSystem.snapshot(player);
    if (CheckpointSystem.totemHolds(player)) {
      const state = CheckpointSystem.snapshot(player);
      const inventory = new Inventory(state.inventory);
      inventory.remove(TOTEM.id);
      return { ...state, inventory: inventory.serialize() };
    }
    const level = CheckpointSystem.reviveLevel(player);
    return { level, levelProgress: level < player.level ? 0 : player.levelProgress, inventory: player.inventory.serialize() };
  }

  static checkpointAfterDeath(player, state) {
    if (CheckpointSystem.keepsEverything(player.difficulty)) return state;
    const { checkpoint } = player;
    if (checkpoint && checkpoint.level <= player.level) return CheckpointSystem.copy(checkpoint);
    return CheckpointSystem.fallback(player.level, player.difficulty);
  }

  static fallback(level, difficulty) {
    return { level: CheckpointSystem.highestCheckpointLevel(level, difficulty), levelProgress: 0, inventory: {} };
  }

  static isOutdated(checkpoint, { level, difficulty }) {
    return !CheckpointSystem.keepsEverything(difficulty) && checkpoint.level < CheckpointSystem.highestCheckpointLevel(level, difficulty);
  }

  static copy(checkpoint) {
    return { level: checkpoint.level, levelProgress: checkpoint.levelProgress ?? 0, inventory: { ...(checkpoint.inventory ?? {}) } };
  }
}
