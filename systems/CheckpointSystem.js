import { CONFIG } from '../data/config.js';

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

  static snapshot(player) {
    return {
      level: player.level,
      statPoints: { ...player.statPoints },
      unspentPoints: player.unspentPoints,
    };
  }

  static levelReached(player) {
    if (CheckpointSystem.isCheckpointLevel(player.level, player.difficulty)) player.checkpoint = CheckpointSystem.snapshot(player);
  }

  static recordEntry(player) {
    player.checkpoint = CheckpointSystem.snapshot(player);
    return player.checkpoint;
  }

  static reviveState(player) {
    if (CheckpointSystem.rule(player.difficulty).type === 'atDeath') return CheckpointSystem.snapshot(player);
    const { checkpoint } = player;
    if (checkpoint && checkpoint.level <= player.level) return { ...checkpoint, statPoints: { ...checkpoint.statPoints } };
    return CheckpointSystem.fallback(player.level, player.difficulty);
  }

  static fallback(level, difficulty) {
    const checkpointLevel = CheckpointSystem.highestCheckpointLevel(level, difficulty);
    return { level: checkpointLevel, statPoints: {}, unspentPoints: (checkpointLevel - 1) * CONFIG.progression.pointsPerLevel };
  }
}
