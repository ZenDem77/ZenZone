import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { CheckpointSystem } from './CheckpointSystem.js';
import { LevelPlanner } from './LevelPlanner.js';
import { SnapshotSystem } from './SnapshotSystem.js';

export class SaveSystem {
  static owner = CONFIG.online.guestOwner;
  static listeners = new Set();

  static setOwner(owner) {
    SaveSystem.owner = owner || CONFIG.online.guestOwner;
  }

  static onChange(listener) {
    SaveSystem.listeners.add(listener);
    return () => SaveSystem.listeners.delete(listener);
  }

  static notify(change) {
    SaveSystem.listeners.forEach((listener) => {
      try {
        listener(change);
      } catch {
        return;
      }
    });
  }

  static stamp(data) {
    return { ...data, updatedAt: Date.now(), owner: SaveSystem.owner };
  }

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
      levelProgress: player.levelProgress,
      inventory: player.inventory.serialize(),
      difficulty: run.difficulty,
      playtime: Math.floor(run.playtime),
      bossesDefeated: [...run.bossesDefeated],
    };
  }

  static saveRevive(run) {
    if (!run?.player || !run.slot) return false;
    const state = CheckpointSystem.reviveState(run.player);
    SaveSystem.writeCheckpoint(run.slot, run.difficulty, CheckpointSystem.checkpointAfterDeath(run.player, state));
    return SaveSystem.write(run.slot, {
      ...SaveSystem.serialize(run),
      level: state.level,
      levelProgress: state.levelProgress,
      inventory: { ...state.inventory },
    });
  }

  static save(run, snapshot = null) {
    if (!run?.player || !run.slot) return false;
    SaveSystem.writeCheckpoint(run.slot, run.difficulty, run.player.checkpoint);
    const record = SaveSystem.serialize(run);
    return SaveSystem.write(run.slot, snapshot ? { ...record, snapshot } : record);
  }

  static writeCheckpoint(slot, difficulty, checkpoint) {
    if (!slot || !checkpoint) return false;
    const stored = SaveSystem.storeCheckpoint(slot, difficulty, checkpoint);
    if (stored) SaveSystem.notify({ type: 'slot', slot });
    return stored;
  }

  static storeCheckpoint(slot, difficulty, checkpoint) {
    try {
      localStorage.setItem(SaveSystem.checkpointKey(slot, difficulty), JSON.stringify({
        level: checkpoint.level,
        levelProgress: checkpoint.levelProgress ?? 0,
        inventory: { ...(checkpoint.inventory ?? {}) },
      }));
      return true;
    } catch {
      return false;
    }
  }

  static readCheckpoint(slot, data) {
    try {
      const stored = JSON.parse(localStorage.getItem(SaveSystem.checkpointKey(slot, data.difficulty)) ?? 'null');
      if (SaveSystem.isValidCheckpoint(stored, data)) return SaveSystem.normalizeCheckpoint(stored, data);
    } catch {
      return SaveSystem.legacyCheckpoint(data);
    }
    return SaveSystem.legacyCheckpoint(data);
  }

  static legacyCheckpoint(data) {
    if (SaveSystem.isValidCheckpoint(data.legacyCheckpoint, data)) return SaveSystem.normalizeCheckpoint(data.legacyCheckpoint, data);
    return CheckpointSystem.fallback(data.level, data.difficulty);
  }

  static normalizeCheckpoint(checkpoint, data) {
    return {
      level: checkpoint.level,
      levelProgress: SaveSystem.isValidProgress(checkpoint.levelProgress, checkpoint.level, data.difficulty) ? checkpoint.levelProgress : 0,
      inventory: SaveSystem.isInventory(checkpoint.inventory) ? { ...checkpoint.inventory } : {},
    };
  }

  static isValidProgress(progress, level, difficulty) {
    const cap = CONFIG.difficulty.levels[difficulty - 1]?.levelCap ?? level;
    if (level >= cap) return progress === 0;
    return SaveSystem.isWholeNumber(progress, 0, LevelPlanner.levelCost(level) - 1);
  }

  static convertPool(level, difficulty, pool, inventory) {
    const cap = CONFIG.difficulty.levels[difficulty - 1].levelCap;
    const levelProgress = level >= cap ? 0 : Math.min(pool, LevelPlanner.levelCost(level) - 1);
    const stacks = SaveSystem.isInventory(inventory) ? { ...inventory } : {};
    Object.entries(LevelPlanner.refund(pool - levelProgress, difficulty)).forEach(([id, count]) => { stacks[id] = (stacks[id] ?? 0) + count; });
    return { levelProgress, inventory: stacks };
  }

  static isInventory(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  static isValidCheckpoint(checkpoint, data) {
    if (!checkpoint || typeof checkpoint !== 'object') return false;
    return SaveSystem.isWholeNumber(checkpoint.level, 1, data.level);
  }

  static write(slot, data) {
    const stored = SaveSystem.store(slot, SaveSystem.stamp(data));
    if (stored) SaveSystem.notify({ type: 'slot', slot });
    return stored;
  }

  static store(slot, data) {
    try {
      localStorage.setItem(SaveSystem.slotKey(slot), JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  static parse(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  static read(key) {
    const stored = SaveSystem.parse(key);
    const data = SaveSystem.isValidOldVersion(stored) ? SaveSystem.migrate(stored) : stored;
    return SaveSystem.isValid(data) ? data : null;
  }

  static migrate(data) {
    const pool = SaveSystem.isWholeNumber(data.expPool, 0) ? data.expPool : 0;
    const exp = SaveSystem.isWholeNumber(data.exp, 0) ? data.exp : 0;
    return {
      version: CONFIG.save.version,
      classId: data.classId,
      level: data.level,
      ...SaveSystem.convertPool(data.level, data.difficulty, pool + exp, data.inventory),
      difficulty: data.difficulty,
      playtime: data.playtime,
      bossesDefeated: Array.isArray(data.bossesDefeated) ? [...data.bossesDefeated] : [],
      ...(data.checkpoint ? { checkpoint: { level: data.checkpoint.level } } : {}),
      ...(Number.isFinite(data.updatedAt) ? { updatedAt: data.updatedAt } : {}),
      ...(typeof data.owner === 'string' ? { owner: data.owner } : {}),
      updateNotice: true,
    };
  }

  static migrateSlot(slot) {
    const stored = SaveSystem.parse(SaveSystem.slotKey(slot));
    if (!SaveSystem.isValidOldVersion(stored)) return;
    SaveSystem.store(slot, SaveSystem.migrate(stored));
    CONFIG.difficulty.levels.forEach((_, index) => {
      const key = SaveSystem.checkpointKey(slot, index + 1);
      const checkpoint = SaveSystem.parse(key);
      if (!checkpoint || !SaveSystem.isWholeNumber(checkpoint.level, 1)) return;
      const pool = SaveSystem.isWholeNumber(checkpoint.expPool, 0) ? checkpoint.expPool : 0;
      const converted = SaveSystem.convertPool(checkpoint.level, index + 1, pool, checkpoint.inventory);
      try {
        localStorage.setItem(key, JSON.stringify({ level: checkpoint.level, ...converted }));
      } catch {
        return;
      }
    });
  }

  static acknowledgeNotice(slot) {
    const stored = SaveSystem.parse(SaveSystem.slotKey(slot));
    if (!stored?.updateNotice) return;
    delete stored.updateNotice;
    SaveSystem.store(slot, stored);
  }

  static load(slot) {
    SaveSystem.migrateSlot(slot);
    const data = SaveSystem.read(SaveSystem.slotKey(slot));
    if (!data) return null;
    const { checkpoint, snapshot, ...record } = data;
    const loaded = { ...record, legacyCheckpoint: checkpoint };
    const restored = SnapshotSystem.isValid(snapshot) ? { snapshot } : {};
    return { ...record, ...restored, checkpoint: SaveSystem.readCheckpoint(slot, loaded) };
  }

  static hasAnySave() {
    return SaveSystem.slots.some((slot) => SaveSystem.load(slot) !== null);
  }

  static deleteSlot(slot) {
    const removed = SaveSystem.clearSlot(slot);
    if (removed) SaveSystem.notify({ type: 'delete', slot });
    return removed;
  }

  static clearSlot(slot) {
    try {
      localStorage.removeItem(SaveSystem.slotKey(slot));
      CONFIG.difficulty.levels.forEach((_, index) => localStorage.removeItem(SaveSystem.checkpointKey(slot, index + 1)));
      return true;
    } catch {
      return false;
    }
  }

  static exportSlot(slot) {
    SaveSystem.migrateSlot(slot);
    const record = SaveSystem.read(SaveSystem.slotKey(slot));
    if (!record) return null;
    const checkpoints = {};
    CONFIG.difficulty.levels.forEach((_, index) => {
      const stored = SaveSystem.parse(SaveSystem.checkpointKey(slot, index + 1));
      checkpoints[index + 1] = SaveSystem.isValidCheckpoint(stored, record) ? SaveSystem.normalizeCheckpoint(stored, record) : null;
    });
    return { record, checkpoints };
  }

  static normalizeRecord(record) {
    const data = SaveSystem.isValidOldVersion(record) ? SaveSystem.migrate(record) : record;
    return SaveSystem.isValid(data) ? data : null;
  }

  static importSlot(slot, { record, checkpoints }) {
    const data = SaveSystem.normalizeRecord(record);
    if (!data) return false;
    if (!SaveSystem.clearSlot(slot) || !SaveSystem.store(slot, data)) return false;
    Object.entries(checkpoints ?? {}).forEach(([difficulty, checkpoint]) => {
      if (SaveSystem.isWholeNumber(Number(difficulty), 1, CONFIG.difficulty.levels.length) && SaveSystem.isValidCheckpoint(checkpoint, data)) {
        SaveSystem.storeCheckpoint(slot, Number(difficulty), SaveSystem.normalizeCheckpoint(checkpoint, data));
      }
    });
    return true;
  }

  static readKey(key) {
    return SaveSystem.parse(key);
  }

  static writeKey(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  static removeKey(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  static keysWithPrefix(prefix) {
    try {
      return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter((key) => key?.startsWith(prefix));
    } catch {
      return [];
    }
  }

  static migrateLegacySave() {
    const legacy = SaveSystem.read(CONFIG.save.legacyKey);
    if (legacy && !SaveSystem.load(1)) SaveSystem.store(1, legacy);
    try {
      localStorage.removeItem(CONFIG.save.legacyKey);
    } catch {
      return;
    }
  }

  static isWholeNumber(value, min, max = Infinity) {
    return Number.isInteger(value) && value >= min && value <= max;
  }

  static isValidBase(data) {
    if (!data || typeof data !== 'object' || !getClass(data.classId)) return false;
    const levels = CONFIG.difficulty.levels;
    if (!SaveSystem.isWholeNumber(data.difficulty, 1, levels.length)) return false;
    if (!SaveSystem.isWholeNumber(data.level, 1, levels[data.difficulty - 1].levelCap)) return false;
    if (!SaveSystem.isWholeNumber(data.playtime, 0)) return false;
    return data.bossesDefeated === undefined || SaveSystem.isValidBossList(data.bossesDefeated);
  }

  static isValidOldVersion(data) {
    return Number.isInteger(data?.version) && data.version < CONFIG.save.version && SaveSystem.isValidBase(data);
  }

  static isValid(data) {
    if (!SaveSystem.isValidBase(data) || data.version !== CONFIG.save.version) return false;
    if (!SaveSystem.isValidProgress(data.levelProgress, data.level, data.difficulty)) return false;
    return data.inventory === undefined || SaveSystem.isInventory(data.inventory);
  }

  static isValidBossList(list) {
    return Array.isArray(list) && list.every((difficulty) => SaveSystem.isWholeNumber(difficulty, 1, CONFIG.difficulty.levels.length));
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
    try {
      return SaveSystem.normalizeTutorial(JSON.parse(localStorage.getItem(CONFIG.save.tutorialKey) ?? 'null'));
    } catch {
      return SaveSystem.normalizeTutorial(null);
    }
  }

  static normalizeTutorial(data) {
    if (!data || typeof data !== 'object') return { simpleMode: false, finished: [], hidePrompt: false };
    return {
      simpleMode: data.simpleMode === true,
      finished: Array.isArray(data.finished) ? data.finished.filter((id) => typeof id === 'string') : [],
      hidePrompt: data.hidePrompt === true,
    };
  }

  static saveTutorialProgress(progress) {
    const stored = SaveSystem.storeTutorialProgress(progress);
    if (stored) SaveSystem.notify({ type: 'tutorial' });
    return stored;
  }

  static storeTutorialProgress(progress) {
    try {
      localStorage.setItem(CONFIG.save.tutorialKey, JSON.stringify(SaveSystem.normalizeTutorial(progress)));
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
    player.checkpoint = CheckpointSystem.copy(data.checkpoint);
    player.inventory.load(data.inventory);
    player.levelProgress = SaveSystem.isValidProgress(data.levelProgress, data.level, data.difficulty) ? data.levelProgress : 0;
    player.hp = player.maxHp;
  }
}
