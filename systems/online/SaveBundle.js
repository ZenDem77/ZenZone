import { CONFIG } from '../../data/config.js';
import { SaveSystem } from '../SaveSystem.js';

export class SaveBundle {
  static steps = {};

  static deletedHash = 'deleted';

  static empty() {
    return { bundleVersion: CONFIG.online.bundleVersion, slots: {}, tutorial: null, updatedAt: 0 };
  }

  static migrate(raw) {
    if (!raw || typeof raw !== 'object' || !Number.isInteger(raw.bundleVersion)) return SaveBundle.empty();
    if (raw.bundleVersion > CONFIG.online.bundleVersion) return null;
    let bundle = raw;
    for (let version = raw.bundleVersion; version < CONFIG.online.bundleVersion; version++) {
      const step = SaveBundle.steps[version];
      bundle = step ? step(bundle) : { ...bundle, bundleVersion: version + 1 };
    }
    return SaveBundle.normalize(bundle);
  }

  static normalize(bundle) {
    const slots = {};
    SaveSystem.slots.forEach((slot) => {
      const entry = SaveBundle.normalizeSlot(bundle.slots?.[slot]);
      if (entry) slots[slot] = entry;
    });
    return {
      bundleVersion: CONFIG.online.bundleVersion,
      slots,
      tutorial: SaveBundle.normalizeTutorial(bundle.tutorial),
      updatedAt: Number.isFinite(bundle.updatedAt) ? bundle.updatedAt : 0,
    };
  }

  static normalizeSlot(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const rev = SaveBundle.rev(entry.rev);
    const updatedAt = Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0;
    if (entry.deleted === true) return { deleted: true, rev, updatedAt };
    const record = SaveSystem.normalizeRecord(entry.record);
    if (!record) return null;
    return { record, checkpoints: SaveBundle.normalizeCheckpoints(entry.checkpoints, record), rev, updatedAt };
  }

  static normalizeCheckpoints(checkpoints, record) {
    const result = {};
    CONFIG.difficulty.levels.forEach((_, index) => {
      const checkpoint = checkpoints?.[index + 1];
      result[index + 1] = SaveSystem.isValidCheckpoint(checkpoint, record) ? SaveSystem.normalizeCheckpoint(checkpoint, record) : null;
    });
    return result;
  }

  static normalizeTutorial(tutorial) {
    if (!tutorial || typeof tutorial !== 'object') return null;
    return { progress: SaveSystem.normalizeTutorial(tutorial.progress), rev: SaveBundle.rev(tutorial.rev), updatedAt: Number.isFinite(tutorial.updatedAt) ? tutorial.updatedAt : 0 };
  }

  static rev(value) {
    return Number.isInteger(value) && value > 0 ? value : 1;
  }

  static slotEntry(local, rev) {
    return { record: SaveBundle.cleanRecord(local.record), checkpoints: local.checkpoints, rev, updatedAt: local.updatedAt };
  }

  static tombstone(rev) {
    return { deleted: true, rev, updatedAt: Date.now() };
  }

  static cleanRecord(record) {
    const { owner, ...rest } = record;
    return rest;
  }

  static hashSlot(entry) {
    if (!entry) return null;
    if (entry.deleted) return SaveBundle.deletedHash;
    const { updatedAt, owner, updateNotice, ...record } = entry.record;
    return SaveBundle.hash(SaveBundle.stableStringify({ record, checkpoints: entry.checkpoints }));
  }

  static hashTutorial(progress) {
    if (!progress) return null;
    return SaveBundle.hash(SaveBundle.stableStringify({ ...progress, finished: [...progress.finished].sort() }));
  }

  static summary(entry) {
    if (!entry?.record) return null;
    const { classId, level, difficulty, playtime } = entry.record;
    return { classId, level, difficulty, playtime, updatedAt: entry.updatedAt };
  }

  static stableStringify(value) {
    if (Array.isArray(value)) return `[${value.map((item) => SaveBundle.stableStringify(item)).join(',')}]`;
    if (value && typeof value === 'object') {
      return `{${Object.keys(value).sort().filter((key) => value[key] !== undefined).map((key) => `${JSON.stringify(key)}:${SaveBundle.stableStringify(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value ?? null);
  }

  static hash(text) {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let index = 0; index < text.length; index++) {
      const code = text.charCodeAt(index);
      h1 = Math.imul(h1 ^ code, 2654435761);
      h2 = Math.imul(h2 ^ code, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
}
