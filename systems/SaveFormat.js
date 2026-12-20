import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { LevelPlanner } from './LevelPlanner.js';
import { CheckpointSystem } from './CheckpointSystem.js';

export class SaveFormat {
  static get slots() {
    return Array.from({ length: CONFIG.save.slotCount }, (_, index) => index + 1);
  }

  static bundleSlots(raw) {
    if (!raw || typeof raw !== 'object' || !Number.isInteger(raw.bundleVersion)) return {};
    if (raw.bundleVersion > CONFIG.online.bundleVersion) return null;
    const slots = {};
    SaveFormat.slots.forEach((slot) => {
      const entry = SaveFormat.normalizeSlot(raw.slots?.[slot]);
      if (entry) slots[slot] = entry;
    });
    return slots;
  }

  static normalizeCheckpoint(checkpoint, data) {
    return {
      level: checkpoint.level,
      levelProgress: SaveFormat.isValidProgress(checkpoint.levelProgress, checkpoint.level, data.difficulty) ? checkpoint.levelProgress : 0,
      inventory: SaveFormat.isInventory(checkpoint.inventory) ? { ...checkpoint.inventory } : {},
    };
  }

  static isValidProgress(progress, level, difficulty) {
    const cap = CONFIG.difficulty.levels[difficulty - 1]?.levelCap ?? level;
    if (level >= cap) return progress === 0;
    return SaveFormat.isWholeNumber(progress, 0, LevelPlanner.levelCost(level) - 1);
  }

  static convertPool(level, difficulty, pool, inventory) {
    const cap = CONFIG.difficulty.levels[difficulty - 1].levelCap;
    const levelProgress = level >= cap ? 0 : Math.min(pool, LevelPlanner.levelCost(level) - 1);
    const stacks = SaveFormat.isInventory(inventory) ? { ...inventory } : {};
    Object.entries(LevelPlanner.refund(pool - levelProgress, difficulty)).forEach(([id, count]) => { stacks[id] = (stacks[id] ?? 0) + count; });
    return { levelProgress, inventory: stacks };
  }

  static isInventory(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  static isValidCheckpoint(checkpoint, data) {
    if (!checkpoint || typeof checkpoint !== 'object') return false;
    return SaveFormat.isWholeNumber(checkpoint.level, 1, data.level);
  }

  static migrate(data) {
    const pool = SaveFormat.isWholeNumber(data.expPool, 0) ? data.expPool : 0;
    const exp = SaveFormat.isWholeNumber(data.exp, 0) ? data.exp : 0;
    return {
      version: CONFIG.save.version,
      classId: data.classId,
      level: data.level,
      ...SaveFormat.convertPool(data.level, data.difficulty, pool + exp, data.inventory),
      difficulty: data.difficulty,
      playtime: data.playtime,
      bossesDefeated: Array.isArray(data.bossesDefeated) ? [...data.bossesDefeated] : [],
      ...(data.checkpoint ? { checkpoint: { level: data.checkpoint.level } } : {}),
      ...(Number.isFinite(data.updatedAt) ? { updatedAt: data.updatedAt } : {}),
      ...(typeof data.owner === 'string' ? { owner: data.owner } : {}),
      updateNotice: true,
    };
  }

  static normalizeRecord(record) {
    const data = SaveFormat.isValidOldVersion(record) ? SaveFormat.migrate(record) : record;
    return SaveFormat.isValid(data) ? data : null;
  }

  static isWholeNumber(value, min, max = Infinity) {
    return Number.isInteger(value) && value >= min && value <= max;
  }

  static isValidBase(data) {
    if (!data || typeof data !== 'object' || !getClass(data.classId)) return false;
    const levels = CONFIG.difficulty.levels;
    if (!SaveFormat.isWholeNumber(data.difficulty, 1, levels.length)) return false;
    if (!SaveFormat.isWholeNumber(data.level, 1, levels[data.difficulty - 1].levelCap)) return false;
    if (!SaveFormat.isWholeNumber(data.playtime, 0)) return false;
    return data.bossesDefeated === undefined || SaveFormat.isValidBossList(data.bossesDefeated);
  }

  static isValidOldVersion(data) {
    return Number.isInteger(data?.version) && data.version < CONFIG.save.version && SaveFormat.isValidBase(data);
  }

  static isValid(data) {
    if (!SaveFormat.isValidBase(data) || data.version !== CONFIG.save.version) return false;
    if (!SaveFormat.isValidProgress(data.levelProgress, data.level, data.difficulty)) return false;
    return data.inventory === undefined || SaveFormat.isInventory(data.inventory);
  }

  static isValidBossList(list) {
    return Array.isArray(list) && list.every((difficulty) => SaveFormat.isWholeNumber(difficulty, 1, CONFIG.difficulty.levels.length));
  }

  static normalizeCheckpoints(checkpoints, record) {
    const result = {};
    CONFIG.difficulty.levels.forEach((_, index) => {
      const checkpoint = checkpoints?.[index + 1];
      result[index + 1] = SaveFormat.isValidCheckpoint(checkpoint, record) ? SaveFormat.normalizeCheckpoint(checkpoint, record) : null;
    });
    return result;
  }

  static normalizeSlot(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const rev = SaveFormat.rev(entry.rev);
    const updatedAt = Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0;
    if (entry.deleted === true) return { deleted: true, rev, updatedAt };
    const record = SaveFormat.normalizeRecord(entry.record);
    if (!record) return null;
    return { record, checkpoints: SaveFormat.normalizeCheckpoints(entry.checkpoints, record), rev, updatedAt };
  }

  static rev(value) {
    return Number.isInteger(value) && value > 0 ? value : 1;
  }

  static serialize(run) {
    const { player } = run;
    return {
      version: CONFIG.save.version,
      classId: run.classId,
      level: player.level,
      levelProgress: player.levelProgress,
      inventory: player.inventory.serialize(),
      difficulty: run.difficulty,
      playtime: Math.floor(run.playtime),
      bossesDefeated: [...run.bossesDefeated],
    };
  }

  static applyToPlayer(data, player) {
    player.level = data.level;
    player.checkpoint = CheckpointSystem.copy(data.checkpoint);
    player.inventory.load(data.inventory);
    player.levelProgress = SaveFormat.isValidProgress(data.levelProgress, data.level, data.difficulty) ? data.levelProgress : 0;
    player.hp = player.maxHp;
  }

  static newRecord(classId) {
    return {
      version: CONFIG.save.version,
      classId,
      level: 1,
      levelProgress: 0,
      inventory: {},
      difficulty: 1,
      playtime: 0,
      bossesDefeated: [],
    };
  }
}
