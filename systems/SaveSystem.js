import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { CheckpointSystem } from './CheckpointSystem.js';

export class SaveSystem {
  static slotKey(slot) {
    return `${CONFIG.save.slotKeyPrefix}${slot}`;
  }

  static checkpointKey(slot, difficulty) {
    return `${SaveSystem.slotKey(slot)}${CONFIG.save.checkpointKeyInfix}${difficulty}`;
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
      bossesDefeated: [...run.bossesDefeated],
    };
  }

  static saveRevive(run) {
    if (!run?.player || !run.slot) return false;
    const state = CheckpointSystem.reviveState(run.player);
    SaveSystem.writeCheckpoint(run.slot, run.difficulty, state);
    return SaveSystem.write(run.slot, {
      ...SaveSystem.serialize(run),
      level: state.level,
      exp: 0,
      statPoints: { ...state.statPoints },
      unspentPoints: state.unspentPoints,
    });
  }

  static save(run) {
    if (!run?.player || !run.slot) return false;
    SaveSystem.writeCheckpoint(run.slot, run.difficulty, run.player.checkpoint);
    return SaveSystem.write(run.slot, SaveSystem.serialize(run));
  }

  static writeCheckpoint(slot, difficulty, checkpoint) {
    if (!slot || !checkpoint) return false;
    try {
      localStorage.setItem(SaveSystem.checkpointKey(slot, difficulty), JSON.stringify({
        level: checkpoint.level,
        statPoints: { ...checkpoint.statPoints },
        unspentPoints: checkpoint.unspentPoints,
      }));
      return true;
    } catch {
      return false;
    }
  }

  static readCheckpoint(slot, data) {
    try {
      const stored = JSON.parse(localStorage.getItem(SaveSystem.checkpointKey(slot, data.difficulty)) ?? 'null');
      if (SaveSystem.isValidCheckpoint(stored, data)) return stored;
    } catch {
      return SaveSystem.legacyCheckpoint(data);
    }
    return SaveSystem.legacyCheckpoint(data);
  }

  static legacyCheckpoint(data) {
    if (SaveSystem.isValidCheckpoint(data.legacyCheckpoint, data)) return data.legacyCheckpoint;
    return CheckpointSystem.fallback(data.level, data.difficulty);
  }

  static isValidCheckpoint(checkpoint, data) {
    if (!checkpoint || typeof checkpoint !== 'object') return false;
    if (!SaveSystem.isWholeNumber(checkpoint.level, 1, data.level)) return false;
    return SaveSystem.isValidAllocation(checkpoint);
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
      return SaveSystem.isValid(data) ? data : null;
    } catch {
      return null;
    }
  }

  static load(slot) {
    const data = SaveSystem.read(SaveSystem.slotKey(slot));
    if (!data) return null;
    const { checkpoint, ...record } = data;
    const loaded = { ...record, legacyCheckpoint: checkpoint };
    return { ...record, checkpoint: SaveSystem.readCheckpoint(slot, loaded) };
  }

  static hasAnySave() {
    return SaveSystem.slots.some((slot) => SaveSystem.load(slot) !== null);
  }

  static deleteSlot(slot) {
    try {
      localStorage.removeItem(SaveSystem.slotKey(slot));
      CONFIG.difficulty.levels.forEach((_, index) => localStorage.removeItem(SaveSystem.checkpointKey(slot, index + 1)));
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
    if (data.bossesDefeated !== undefined && !SaveSystem.isValidBossList(data.bossesDefeated)) return false;
    return SaveSystem.isValidAllocation(data);
  }

  static isValidBossList(list) {
    return Array.isArray(list) && list.every((difficulty) => SaveSystem.isWholeNumber(difficulty, 1, CONFIG.difficulty.levels.length));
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

  static loadTutorialProgress() {
    const defaults = { simpleMode: false, finished: [], hidePrompt: false };
    try {
      const data = JSON.parse(localStorage.getItem(CONFIG.save.tutorialKey) ?? 'null');
      if (!data || typeof data !== 'object') return defaults;
      return {
        simpleMode: data.simpleMode === true,
        finished: Array.isArray(data.finished) ? data.finished.filter((id) => typeof id === 'string') : [],
        hidePrompt: data.hidePrompt === true,
      };
    } catch {
      return defaults;
    }
  }

  static saveTutorialProgress(progress) {
    try {
      localStorage.setItem(CONFIG.save.tutorialKey, JSON.stringify(progress));
      return true;
    } catch {
      return false;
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
