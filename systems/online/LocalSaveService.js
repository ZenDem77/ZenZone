import { CONFIG } from '../../data/config.js';
import { SaveSystem } from '../SaveSystem.js';

export class LocalSaveService {
  static get slots() {
    return SaveSystem.slots;
  }

  static exportSlot(slot) {
    const exported = SaveSystem.exportSlot(slot);
    if (!exported) return null;
    const { record } = exported;
    return {
      ...exported,
      updatedAt: Number.isFinite(record.updatedAt) ? record.updatedAt : 0,
      owner: typeof record.owner === 'string' ? record.owner : CONFIG.online.guestOwner,
    };
  }

  static importSlot(slot, entry, owner) {
    const record = { ...entry.record, owner, updatedAt: Number.isFinite(entry.updatedAt) ? entry.updatedAt : entry.record.updatedAt ?? 0 };
    return SaveSystem.importSlot(slot, { record, checkpoints: entry.checkpoints });
  }

  static retagSlot(slot, owner) {
    const exported = SaveSystem.exportSlot(slot);
    if (!exported) return false;
    return SaveSystem.importSlot(slot, { record: { ...exported.record, owner }, checkpoints: exported.checkpoints });
  }

  static clearSlot(slot) {
    return SaveSystem.clearSlot(slot);
  }

  static exportTutorial() {
    return SaveSystem.loadTutorialProgress();
  }

  static importTutorial(progress) {
    return SaveSystem.storeTutorialProgress(progress);
  }

  static readMeta() {
    const meta = SaveSystem.readKey(CONFIG.online.syncKey);
    return meta && typeof meta === 'object' ? meta : null;
  }

  static writeMeta(meta) {
    return SaveSystem.writeKey(CONFIG.online.syncKey, meta);
  }

  static profileKey(userId) {
    return `${CONFIG.online.profileKeyPrefix}${userId}`;
  }

  static readProfile(userId) {
    const profile = SaveSystem.readKey(LocalSaveService.profileKey(userId));
    return typeof profile?.username === 'string' ? profile : null;
  }

  static writeProfile(userId, profile) {
    return profile ? SaveSystem.writeKey(LocalSaveService.profileKey(userId), { username: profile.username }) : SaveSystem.removeKey(LocalSaveService.profileKey(userId));
  }

  static stashKey(userId, slot) {
    return `${CONFIG.online.stashKeyPrefix}${userId}.${slot}`;
  }

  static stashSlot(userId, slot, extra = {}) {
    const exported = LocalSaveService.exportSlot(slot);
    if (exported && !SaveSystem.writeKey(LocalSaveService.stashKey(userId, slot), { ...exported, ...extra })) return false;
    return SaveSystem.clearSlot(slot);
  }

  static readStash(userId, slot) {
    return SaveSystem.readKey(LocalSaveService.stashKey(userId, slot));
  }

  static removeStash(userId, slot) {
    return SaveSystem.removeKey(LocalSaveService.stashKey(userId, slot));
  }

  static eraseUser(userId) {
    LocalSaveService.slots.forEach((slot) => {
      if (LocalSaveService.exportSlot(slot)?.owner === userId) SaveSystem.clearSlot(slot);
    });
    SaveSystem.keysWithPrefix(`${CONFIG.online.stashKeyPrefix}${userId}.`).forEach((key) => SaveSystem.removeKey(key));
    SaveSystem.removeKey(LocalSaveService.profileKey(userId));
    const meta = LocalSaveService.readMeta();
    if (meta?.users?.[userId]) {
      delete meta.users[userId];
      LocalSaveService.writeMeta(meta);
    }
  }

  static stashedUsers() {
    const prefix = CONFIG.online.stashKeyPrefix;
    return [...new Set(SaveSystem.keysWithPrefix(prefix).map((key) => key.slice(prefix.length).split('.')[0]))];
  }
}
