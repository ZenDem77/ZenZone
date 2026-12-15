import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { LevelSystem } from './LevelSystem.js';

export class SaveSystem {
  static slotKey(slot) {
    return `${CONFIG.save.slotKeyPrefix}${slot}`;
  }

  static get slots() {
    return Array.from({ length: CONFIG.save.slotCount }, (_, index) => index + 1);
  }

  static serialize(run) {
    const { player } = run;
    return {
      version: CONFIG.save.version,
      classId: run.classId,
      level: player.level,
      exp: player.exp,
      statPoints: { ...player.statPoints },
      unspentPoints: player.unspentPoints,
      difficulty: run.difficulty,
      playtime: Math.floor(run.playtime),
      checkpoint: {
        level: player.checkpoint.level,
        statPoints: { ...player.checkpoint.statPoints },
        unspentPoints: player.checkpoint.unspentPoints,
      },
    };
  }

  static saveCheckpoint(run) {
    if (!run?.player || !run.slot) return false;
    const data = SaveSystem.serialize(run);
    const { checkpoint } = data;
    return SaveSystem.write(run.slot, {
      ...data,
      level: checkpoint.level,
      exp: 0,
      statPoints: { ...checkpoint.statPoints },
      unspentPoints: checkpoint.unspentPoints,
    });
  }

  static legacyCheckpoint(level) {
    const checkpointLevel = LevelSystem.checkpointLevel(level);
    return { level: checkpointLevel, statPoints: {}, unspentPoints: (checkpointLevel - 1) * CONFIG.progression.pointsPerLevel };
  }

  static save(run) {
    if (!run?.player || !run.slot) return false;
    return SaveSystem.write(run.slot, SaveSystem.serialize(run));
  }

  static write(slot, data) {
    try {
      localStorage.setItem(SaveSystem.slotKey(slot), JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  static read(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data && typeof data === 'object' && !data.checkpoint && Number.isInteger(data.level)) data.checkpoint = SaveSystem.legacyCheckpoint(data.level);
      return SaveSystem.isValid(data) ? data : null;
    } catch {
      return null;
    }
  }

  static load(slot) {
    return SaveSystem.read(SaveSystem.slotKey(slot));
  }

  static hasAnySave() {
    return SaveSystem.slots.some((slot) => SaveSystem.load(slot) !== null);
  }

  static deleteSlot(slot) {
    try {
      localStorage.removeItem(SaveSystem.slotKey(slot));
      return true;
    } catch {
      return false;
    }
  }

  static migrateLegacySave() {
    const legacy = SaveSystem.read(CONFIG.save.legacyKey);
    if (legacy && !SaveSystem.load(1)) SaveSystem.write(1, legacy);
    try {
      localStorage.removeItem(CONFIG.save.legacyKey);
    } catch {
      return;
    }
  }

  static isWholeNumber(value, min, max = Infinity) {
    return Number.isInteger(value) && value >= min && value <= max;
  }

  static isValid(data) {
    if (!data || typeof data !== 'object' || data.version !== CONFIG.save.version) return false;
    if (!getClass(data.classId)) return false;
    const levels = CONFIG.difficulty.levels;
    if (!SaveSystem.isWholeNumber(data.difficulty, 1, levels.length)) return false;
    if (!SaveSystem.isWholeNumber(data.level, 1, levels[data.difficulty - 1].levelCap)) return false;
    if (!SaveSystem.isWholeNumber(data.exp, 0)) return false;
    if (!SaveSystem.isWholeNumber(data.playtime, 0)) return false;
    if (!SaveSystem.isValidAllocation(data)) return false;
    const { checkpoint } = data;
    if (!checkpoint || typeof checkpoint !== 'object') return false;
    if (!SaveSystem.isWholeNumber(checkpoint.level, 1, data.level)) return false;
    if (checkpoint.level !== LevelSystem.checkpointLevel(checkpoint.level)) return false;
    return SaveSystem.isValidAllocation(checkpoint);
  }

  static isValidAllocation({ level, statPoints, unspentPoints }) {
    if (!SaveSystem.isWholeNumber(unspentPoints, 0)) return false;
    if (!statPoints || typeof statPoints !== 'object') return false;
    let spent = 0;
    for (const [key, points] of Object.entries(statPoints)) {
      const stat = CONFIG.stats.find((entry) => entry.key === key);
      if (!stat || !SaveSystem.isWholeNumber(points, 0, stat.cap)) return false;
      spent += points;
    }
    return spent + unspentPoints === (level - 1) * CONFIG.progression.pointsPerLevel;
  }

  static loadSettings() {
    const defaults = { volume: CONFIG.audio.defaultVolume, muted: false };
    try {
      const data = JSON.parse(localStorage.getItem(CONFIG.save.settingsKey) ?? 'null');
      const volumeValid = typeof data?.volume === 'number' && data.volume >= 0 && data.volume <= 1;
      if (!volumeValid || typeof data.muted !== 'boolean') return defaults;
      return { volume: data.volume, muted: data.muted };
    } catch {
      return defaults;
    }
  }

  static saveSettings(settings) {
    try {
      localStorage.setItem(CONFIG.save.settingsKey, JSON.stringify(settings));
      return true;
    } catch {
      return false;
    }
  }

  static applyToPlayer(data, player) {
    player.level = data.level;
    player.exp = data.exp;
    player.statPoints = { ...data.statPoints };
    player.unspentPoints = data.unspentPoints;
    player.checkpoint = { ...data.checkpoint, statPoints: { ...data.checkpoint.statPoints } };
    player.hp = player.maxHp;
  }
}
