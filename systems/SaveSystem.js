import { CONFIG } from '../data/config.js';
import { SMOOTH } from '../data/smooth.js';
import { FRAME_RATE } from '../data/frameRate.js';
import { getClass } from '../data/classes.js';
import { materialsFor } from '../data/items.js';
import { ClassSystem } from './ClassSystem.js';
import { CheckpointSystem } from './CheckpointSystem.js';
import { LevelPlanner } from './LevelPlanner.js';
import { SnapshotSystem } from './SnapshotSystem.js';

export class SaveSystem {
  static tab = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

  static openKey(slot) {
    return `${CONFIG.save.openKeyPrefix}${slot}`;
  }

  static claim(slot) {
    try {
      localStorage.setItem(SaveSystem.openKey(slot), SaveSystem.tab);
    } catch {
      SaveSystem.release(slot);
    }
  }

  static release(slot) {
    try {
      localStorage.removeItem(SaveSystem.openKey(slot));
    } catch {
      return;
    }
  }

  static holds(slot) {
    try {
      const holder = localStorage.getItem(SaveSystem.openKey(slot));
      return holder === null || holder === SaveSystem.tab;
    } catch {
      return true;
    }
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
      name: SaveSystem.cleanName(run.name),
      savedAt: run.savedAt,
      classId: run.classId,
      classPath: [...player.path],
      minorRank: player.minorRank,
      level: player.level,
      levelProgress: player.levelProgress,
      inventory: player.inventory.serialize(),
      difficulty: run.difficulty,
      playtime: Math.floor(run.playtime),
      bossesDefeated: [...run.bossesDefeated],
      crystalsClaimed: [...run.crystalsClaimed],
      legendsSinceCrystal: run.legendsSinceCrystal,
      guide: run.guide.serialize(),
      scroll: run.scroll.serialize(),
      discoveries: run.discoveries.serialize(),
      gates: run.gates.serialize(),
      quests: run.quests.serialize(),
      titles: run.titles.serialize(),
      companion: run.companion.serialize(),
      story: run.story.serialize(),
      kiyo: run.kiyo.serialize(),
      arena: run.arena.serialize(),
      keepsakes: [...run.keepsakes],
      waystone: run.waystone ? { ...run.waystone } : null,
      lucky: run.lucky,
    };
  }

  static cleanName(value) {
    return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, CONFIG.save.nameLength).trim() : '';
  }

  static rename(slot, name) {
    const stored = SaveSystem.parse(SaveSystem.slotKey(slot));
    if (!stored || typeof stored !== 'object') return false;
    SaveSystem.claim(slot);
    return SaveSystem.write(slot, { ...stored, name: SaveSystem.cleanName(name) });
  }

  static emptySlot() {
    return SaveSystem.slots.find((slot) => SaveSystem.parse(SaveSystem.slotKey(slot)) === null) ?? null;
  }

  static copy(slot, name) {
    const target = SaveSystem.emptySlot();
    const stored = SaveSystem.parse(SaveSystem.slotKey(slot));
    if (!target || !stored) return null;
    if (!SaveSystem.write(target, { ...stored, name: SaveSystem.cleanName(name) })) return null;
    CONFIG.difficulty.levels.forEach((_, index) => {
      const checkpoint = SaveSystem.parse(SaveSystem.checkpointKey(slot, index + 1));
      if (checkpoint) SaveSystem.writeCheckpoint(target, index + 1, checkpoint);
    });
    return target;
  }

  static latestSlot() {
    const saves = SaveSystem.slots.map((slot) => ({ slot, data: SaveSystem.load(slot) })).filter(({ data }) => data !== null);
    saves.sort((a, b) => b.data.savedAt - a.data.savedAt || b.data.playtime - a.data.playtime);
    return saves[0] ?? null;
  }

  static readGuide(value) {
    if (!value || typeof value !== 'object' || !Array.isArray(value.seen)) return { seen: [], skipped: true, offerSkip: false };
    return { seen: value.seen.filter((id) => typeof id === 'string'), skipped: value.skipped === true, offerSkip: value.offerSkip === true };
  }

  static saveGuide(slot, guide) {
    const stored = SaveSystem.parse(SaveSystem.slotKey(slot));
    if (!stored || typeof stored !== 'object' || !SaveSystem.holds(slot)) return false;
    return SaveSystem.write(slot, { ...stored, guide });
  }

  static saveScroll(slot, scroll) {
    const stored = SaveSystem.parse(SaveSystem.slotKey(slot));
    if (!stored || typeof stored !== 'object' || !SaveSystem.holds(slot)) return false;
    return SaveSystem.write(slot, { ...stored, scroll });
  }

  static saveRevive(run) {
    if (!run?.player || !run.slot || !SaveSystem.holds(run.slot)) return false;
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
    if (!run?.player || !run.slot || !SaveSystem.holds(run.slot)) return false;
    SaveSystem.writeCheckpoint(run.slot, run.difficulty, run.player.checkpoint);
    const record = SaveSystem.serialize(run);
    return SaveSystem.write(run.slot, snapshot ? { ...record, snapshot } : record);
  }

  static writeCheckpoint(slot, difficulty, checkpoint) {
    if (!slot || !checkpoint) return false;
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

  static normalizeCheckpoint(stored, data) {
    if (CheckpointSystem.isOutdated(stored, data)) return CheckpointSystem.fallback(data.level, data.difficulty);
    const checkpoint = SaveSystem.fitProgress(stored, data.difficulty);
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

  static fitProgress(data, difficulty) {
    const { level, levelProgress, inventory } = data ?? {};
    const cap = CONFIG.difficulty.levels[difficulty - 1]?.levelCap;
    if (!SaveSystem.isWholeNumber(level, 1, cap - 1)) return data;
    const most = LevelPlanner.levelCost(level) - 1;
    if (!SaveSystem.isWholeNumber(levelProgress, most + 1, LevelPlanner.baseCost(level) - 1)) return data;
    const least = Math.min(...materialsFor(difficulty).map(({ exp }) => exp));
    const moved = Math.ceil((levelProgress - most) / least) * least;
    const stacks = SaveSystem.isInventory(inventory) ? { ...inventory } : {};
    Object.entries(LevelPlanner.refund(moved, difficulty)).forEach(([id, count]) => { stacks[id] = (stacks[id] ?? 0) + count; });
    return { ...data, levelProgress: Math.max(0, levelProgress - moved), inventory: stacks };
  }

  static isInventory(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  static isValidCheckpoint(checkpoint, data) {
    if (!checkpoint || typeof checkpoint !== 'object') return false;
    return SaveSystem.isWholeNumber(checkpoint.level, 1, data.level);
  }

  static write(slot, data) {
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
    const data = SaveSystem.fitProgress(SaveSystem.isValidOldVersion(stored) ? SaveSystem.migrate(stored) : stored, stored?.difficulty);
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
      updateNotice: true,
    };
  }

  static migrateSlot(slot) {
    const stored = SaveSystem.parse(SaveSystem.slotKey(slot));
    if (!SaveSystem.isValidOldVersion(stored)) return;
    SaveSystem.write(slot, SaveSystem.migrate(stored));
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
    SaveSystem.write(slot, stored);
  }

  static load(slot) {
    SaveSystem.migrateSlot(slot);
    const data = SaveSystem.read(SaveSystem.slotKey(slot));
    if (!data) return null;
    const { checkpoint, snapshot, ...record } = data;
    const loaded = { ...record, legacyCheckpoint: checkpoint };
    const restored = SnapshotSystem.isValid(snapshot) ? { snapshot } : {};
    const crystalsClaimed = SaveSystem.isValidBossList(record.crystalsClaimed) ? record.crystalsClaimed : [];
    const classPath = ClassSystem.cleanPath(getClass(record.classId), record.classPath);
    const minorRank = ClassSystem.cleanMinorRank(getClass(record.classId), classPath, record.minorRank);
    const legendsSinceCrystal = SaveSystem.isWholeNumber(record.legendsSinceCrystal, 0) ? record.legendsSinceCrystal : 0;
    const savedAt = SaveSystem.isWholeNumber(record.savedAt, 0) ? record.savedAt : 0;
    return { ...record, ...restored, name: SaveSystem.cleanName(record.name), savedAt, crystalsClaimed, legendsSinceCrystal, classPath, minorRank, guide: SaveSystem.readGuide(record.guide), checkpoint: SaveSystem.readCheckpoint(slot, loaded) };
  }

  static deleteSlot(slot, deletedAt = 0) {
    const save = SaveSystem.load(slot) && SaveSystem.parse(SaveSystem.slotKey(slot));
    const checkpoints = CONFIG.difficulty.levels.map((_, index) => SaveSystem.parse(SaveSystem.checkpointKey(slot, index + 1)));
    const kept = [{ slot, deletedAt, save, checkpoints }, ...SaveSystem.deletedSaves()].slice(0, CONFIG.save.deletedLimit);
    SaveSystem.claim(slot);
    try {
      SaveSystem.clearSlot(slot);
      if (save) localStorage.setItem(CONFIG.save.deletedKey, JSON.stringify(kept));
      return true;
    } catch {
      if (save) SaveSystem.putBack(slot, { save, checkpoints });
      return false;
    }
  }

  static clearSlot(slot) {
    localStorage.removeItem(SaveSystem.slotKey(slot));
    CONFIG.difficulty.levels.forEach((_, index) => localStorage.removeItem(SaveSystem.checkpointKey(slot, index + 1)));
  }

  static putBack(slot, { save, checkpoints }) {
    if (!SaveSystem.write(slot, save)) return false;
    checkpoints.forEach((checkpoint, index) => SaveSystem.writeCheckpoint(slot, index + 1, checkpoint));
    return true;
  }

  static deletedSaves() {
    const stored = SaveSystem.parse(CONFIG.save.deletedKey);
    if (!Array.isArray(stored)) return [];
    const fitted = stored.map((entry) => (entry?.save ? { ...entry, save: SaveSystem.fitProgress(entry.save, entry.save.difficulty) } : entry));
    return fitted.filter((entry) => SaveSystem.isValid(entry?.save)).slice(0, CONFIG.save.deletedLimit).map(({ slot, deletedAt, save, checkpoints }) => ({
      slot: SaveSystem.slots.includes(slot) ? slot : 1,
      deletedAt: SaveSystem.isWholeNumber(deletedAt, 0) ? deletedAt : 0,
      save: { ...save, name: SaveSystem.cleanName(save.name), classPath: ClassSystem.cleanPath(getClass(save.classId), save.classPath) },
      checkpoints: Array.isArray(checkpoints) ? checkpoints.slice(0, CONFIG.difficulty.levels.length) : [],
    }));
  }

  static restoreDeleted(index) {
    const saves = SaveSystem.deletedSaves();
    const entry = saves[index];
    if (!entry) return null;
    const isFree = SaveSystem.parse(SaveSystem.slotKey(entry.slot)) === null;
    const target = isFree ? entry.slot : SaveSystem.emptySlot();
    if (!target) return null;
    const store = (list) => localStorage.setItem(CONFIG.save.deletedKey, JSON.stringify(list));
    try {
      store(saves.filter((other) => other !== entry));
      if (SaveSystem.putBack(target, entry)) return target;
      store(saves);
    } catch {
      return null;
    }
    return null;
  }

  static migrateLegacySave() {
    const legacy = SaveSystem.read(CONFIG.save.legacyKey);
    if (legacy) {
      const slot = SaveSystem.slots.find((entry) => SaveSystem.load(entry) === null);
      if (!slot || !SaveSystem.write(slot, legacy)) return;
    }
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
    const defaults = { volume: CONFIG.audio.defaultVolume, muted: false, musicVolume: CONFIG.audio.defaultMusic, shake: 1, reduceFlashes: false, hideCompanion: false, strongLanguage: true, flatScenes: false, fullscreen: true, scenesTold: false, graphics: 'auto', graphicsAdvice: 0, frameRate: 'auto', frameRateAdvice: FRAME_RATE.auto.first, frameReadout: false };
    try {
      const data = JSON.parse(localStorage.getItem(CONFIG.save.settingsKey) ?? 'null');
      const volumeValid = typeof data?.volume === 'number' && data.volume >= 0 && data.volume <= 1;
      const comfort = {
        musicVolume: typeof data?.musicVolume === 'number' && data.musicVolume >= 0 && data.musicVolume <= 1 ? data.musicVolume : defaults.musicVolume,
        shake: CONFIG.comfort.shakeLevels.includes(data?.shake) ? data.shake : defaults.shake,
        reduceFlashes: data?.reduceFlashes === true,
        hideCompanion: data?.hideCompanion === true,
        strongLanguage: data?.strongLanguage !== false,
        flatScenes: data?.flatScenes === true,
        fullscreen: data?.fullscreen !== false,
        scenesTold: data?.scenesTold === true,
        graphics: SMOOTH.modes.includes(data?.graphics) ? data.graphics : defaults.graphics,
        graphicsAdvice: SMOOTH.levels[data?.graphicsAdvice] ? data.graphicsAdvice : defaults.graphicsAdvice,
        frameRate: FRAME_RATE.modes.includes(data?.frameRate) ? data.frameRate : defaults.frameRate,
        frameRateAdvice: FRAME_RATE.auto.rates.includes(data?.frameRateAdvice) ? data.frameRateAdvice : defaults.frameRateAdvice,
        frameReadout: data?.frameReadout === true,
      };
      if (!volumeValid || typeof data.muted !== 'boolean') return { ...defaults, ...comfort };
      return { volume: data.volume, muted: data.muted, ...comfort };
    } catch {
      return defaults;
    }
  }

  static loadTutorialProgress() {
    const defaults = { simpleMode: false, finished: [], guideStarted: false, words: [] };
    try {
      const data = JSON.parse(localStorage.getItem(CONFIG.save.tutorialKey) ?? 'null');
      if (!data || typeof data !== 'object') return defaults;
      return {
        simpleMode: data.simpleMode === true,
        finished: Array.isArray(data.finished) ? data.finished.filter((id) => typeof id === 'string') : [],
        guideStarted: data.guideStarted === true,
        words: Array.isArray(data.words) ? data.words.filter((id) => typeof id === 'string') : [],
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

  static loadNotesRead() {
    try {
      return localStorage.getItem(CONFIG.save.notesKey);
    } catch {
      return null;
    }
  }

  static saveNotesRead(version) {
    try {
      localStorage.setItem(CONFIG.save.notesKey, version);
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
    player.setPath(data.classPath, data.minorRank);
    player.checkpoint = CheckpointSystem.copy(data.checkpoint);
    player.inventory.load(data.inventory);
    player.levelProgress = SaveSystem.isValidProgress(data.levelProgress, data.level, data.difficulty) ? data.levelProgress : 0;
    player.hp = player.maxHp;
  }
}
