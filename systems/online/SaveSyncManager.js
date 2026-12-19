import { CONFIG } from '../../data/config.js';
import { SaveSystem } from '../SaveSystem.js';
import { SaveBundle } from './SaveBundle.js';
import { SaveService } from './SaveService.js';
import { LocalSaveService } from './LocalSaveService.js';

export class SaveSyncManager {
  constructor({ onLocalChange = () => {}, isSlotBusy = () => false, getAccessToken = () => null } = {}) {
    this.onLocalChange = onLocalChange;
    this.isSlotBusy = isSlotBusy;
    this.getAccessToken = getAccessToken;
    this.userId = null;
    this.conflicts = [];
    this.decisions = new Map();
    this.cloud = null;
    this.running = null;
    this.status = 'idle';
    this.debounceTimer = null;
    this.retryTimer = null;
    this.retryAttempt = 0;
    this.changeSeq = 0;
    SaveSystem.onChange(() => this.onSaveChange());
  }

  setUser(userId) {
    this.clearTimers();
    this.retryAttempt = 0;
    this.userId = userId ?? null;
    this.conflicts = [];
    this.decisions.clear();
    this.cloud = null;
    this.status = 'idle';
    SaveSystem.setOwner(this.userId ?? CONFIG.online.guestOwner);
  }

  get dirty() {
    return Boolean(this.userId) && this.readRoot().users[this.userId]?.dirty === true;
  }

  setDirty(userId, dirty) {
    const root = this.readRoot();
    const meta = root.users[userId];
    if (!meta && !dirty) return;
    root.users[userId] = { ...(meta ?? { rowVersion: null, slots: {}, tutorial: null }), dirty };
    LocalSaveService.writeMeta(root);
  }

  onSaveChange() {
    if (!this.userId) return;
    this.changeSeq++;
    this.setDirty(this.userId, true);
    if (this.status !== 'syncing') this.status = 'pending';
    this.schedule(CONFIG.online.sync.debounce);
  }

  schedule(seconds) {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.flush(), seconds * 1000);
  }

  clearTimers() {
    clearTimeout(this.debounceTimer);
    clearTimeout(this.retryTimer);
    this.debounceTimer = null;
    this.retryTimer = null;
  }

  async flush() {
    this.clearTimers();
    const userId = this.userId;
    if (!userId) return { ok: false, error: 'signedOut', conflicts: [] };
    if (navigator.onLine === false) {
      this.status = 'offline';
      return { ok: false, error: 'network', conflicts: this.conflicts };
    }
    if (this.running) await this.running;
    if (userId !== this.userId) return { ok: false, error: 'signedOut', conflicts: [] };
    const seq = this.changeSeq;
    const result = await this.sync();
    if (userId !== this.userId) return result;
    if (result.ok) {
      this.retryAttempt = 0;
      if (seq === this.changeSeq) this.setDirty(userId, false);
      else {
        this.status = 'pending';
        this.schedule(CONFIG.online.sync.debounce);
      }
      return result;
    }
    if (result.error === 'network' && navigator.onLine === false) this.status = 'offline';
    else if (SaveSyncManager.retryable(result.error)) this.scheduleRetry();
    return result;
  }

  static retryable(error) {
    return error === 'network' || error === 'unknown' || error === 'conflict';
  }

  scheduleRetry() {
    const delays = CONFIG.online.sync.retryDelays;
    const delay = delays[Math.min(this.retryAttempt, delays.length - 1)];
    this.retryAttempt++;
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.flush(), delay * 1000);
  }

  onOnline() {
    if (!this.userId) return;
    this.retryAttempt = 0;
    if (this.dirty || this.status === 'offline' || this.status === 'error') this.flush();
  }

  onOffline() {
    if (this.userId && this.status !== 'syncing') this.status = 'offline';
  }

  flushOnUnload() {
    const userId = this.userId;
    if (!userId || !this.dirty || !this.cloud || this.cloud.version === null) return false;
    const bundle = this.unloadBundle(userId);
    if (!bundle) return false;
    return SaveService.saveOnUnload(userId, this.getAccessToken(), bundle, this.cloud.version);
  }

  unloadBundle(userId) {
    const { bundle } = this.cloud;
    const meta = this.readMeta(userId);
    const conflicted = new Set(this.conflicts.map((conflict) => conflict.slot));
    const slots = { ...bundle.slots };
    let changed = false;
    SaveSystem.slots.forEach((slot) => {
      if (conflicted.has(slot)) return;
      const base = meta.slots[slot] ?? { baseRev: 0, hash: null };
      const cloudRev = bundle.slots[slot]?.rev ?? 0;
      if (cloudRev !== base.baseRev) return;
      const local = LocalSaveService.exportSlot(slot);
      if (local && local.owner !== userId) return;
      const localHash = local ? SaveBundle.hashSlot(local) : base.hash ? SaveBundle.deletedHash : null;
      if (localHash === base.hash) return;
      slots[slot] = local ? SaveBundle.slotEntry(local, cloudRev + 1) : SaveBundle.tombstone(cloudRev + 1);
      changed = true;
    });
    let tutorial = bundle.tutorial;
    const progress = LocalSaveService.exportTutorial();
    const tutorialHash = SaveBundle.hashTutorial(progress);
    const tutorialRev = bundle.tutorial?.rev ?? 0;
    if (tutorialHash !== (meta.tutorial?.hash ?? null) && tutorialRev === (meta.tutorial?.baseRev ?? 0)) {
      tutorial = { progress, rev: tutorialRev + 1, updatedAt: Date.now() };
      changed = true;
    }
    return changed ? { ...bundle, slots, tutorial, updatedAt: Date.now() } : null;
  }

  sync() {
    if (!this.running) this.running = this.run().finally(() => { this.running = null; });
    return this.running;
  }

  resolve(slot, choice) {
    this.decisions.set(Number(slot), choice);
    return this.sync();
  }

  async run() {
    const userId = this.userId;
    if (!userId) return { ok: false, error: 'signedOut', conflicts: [] };
    if (this.status !== 'error' && this.status !== 'offline') this.status = 'syncing';
    let result = { ok: false, error: 'conflict', conflicts: [] };
    for (let attempt = 0; attempt < CONFIG.online.sync.maxAttempts; attempt++) {
      result = await this.attempt(userId);
      if (result.error !== 'conflict' || userId !== this.userId) break;
    }
    if (userId === this.userId) {
      this.status = result.ok ? 'synced' : result.error === 'network' && navigator.onLine === false ? 'offline' : 'error';
      this.conflicts = result.conflicts ?? [];
    }
    return result;
  }

  async attempt(userId, depth = 0) {
    const loaded = await SaveService.loadCloud(userId);
    if (!loaded.ok) return { ok: false, error: loaded.error, conflicts: this.conflicts };
    if (userId !== this.userId) return { ok: false, error: 'signedOut', conflicts: [] };
    const bundle = SaveBundle.migrate(loaded.row?.data);
    if (!bundle) return { ok: false, error: 'outdated', conflicts: [] };
    const version = loaded.row?.version ?? null;
    const meta = this.readMeta(userId);
    const pendingStash = this.prepareLocals(userId);
    const plan = { uploads: {}, after: [], conflicts: [], changedSlots: [], tutorialChanged: false, stashPending: false };

    SaveSystem.slots.forEach((slot) => {
      const busy = this.isSlotBusy(slot);
      const candidate = this.candidate(slot, userId, busy ? null : pendingStash[slot]);
      if (candidate?.source === 'stash') plan.stashPending = true;
      this.apply(slot, candidate, bundle.slots[slot] ?? null, meta, plan, userId, busy);
    });
    const tutorial = this.mergeTutorial(bundle.tutorial, meta, plan);
    this.writeMeta(userId, meta);

    const slotUploads = Object.keys(plan.uploads).length > 0;
    if (!slotUploads && !tutorial) {
      this.cloud = { bundle, version };
      this.notifyLocal(plan);
      return this.finish(plan, userId, depth);
    }
    const next = { ...bundle, slots: { ...bundle.slots, ...plan.uploads }, tutorial: tutorial ?? bundle.tutorial, updatedAt: Date.now() };
    const saved = await SaveService.saveCloud(userId, next, version);
    if (!saved.ok) {
      this.notifyLocal(plan);
      return { ok: false, error: saved.error, conflicts: plan.conflicts };
    }
    if (userId !== this.userId) return { ok: false, error: 'signedOut', conflicts: [] };
    plan.after.forEach((step) => step(meta));
    meta.rowVersion = saved.row.version;
    this.writeMeta(userId, meta);
    this.cloud = { bundle: next, version: saved.row.version };
    this.notifyLocal(plan);
    return this.finish(plan, userId, depth);
  }

  async finish(plan, userId, depth) {
    this.decisions.clear();
    if (depth === 0 && plan.stashPending && plan.conflicts.every((conflict) => conflict.kind !== 'stash')) return this.attempt(userId, 1);
    return { ok: true, error: null, conflicts: plan.conflicts };
  }

  stashOwnSlots(userId) {
    const meta = this.readMeta(userId);
    SaveSystem.slots.forEach((slot) => {
      const local = LocalSaveService.exportSlot(slot);
      if (!local || local.owner !== userId) return;
      LocalSaveService.stashSlot(userId, slot, { synced: SaveBundle.hashSlot(local) === meta.slots[slot]?.hash });
    });
  }

  prepareLocals(userId) {
    const metaRoot = this.readRoot();
    const pending = {};
    SaveSystem.slots.forEach((slot) => {
      if (this.isSlotBusy(slot)) return;
      const local = LocalSaveService.exportSlot(slot);
      if (local && local.owner !== CONFIG.online.guestOwner && local.owner !== userId) {
        const synced = SaveBundle.hashSlot(local) === metaRoot.users[local.owner]?.slots?.[slot]?.hash;
        LocalSaveService.stashSlot(local.owner, slot, { synced });
      }
      const stash = LocalSaveService.readStash(userId, slot);
      if (!stash) return;
      if (!LocalSaveService.exportSlot(slot)) {
        LocalSaveService.importSlot(slot, stash, userId);
        LocalSaveService.removeStash(userId, slot);
        return;
      }
      if (stash.synced) LocalSaveService.removeStash(userId, slot);
      else pending[slot] = stash;
    });
    return pending;
  }

  candidate(slot, userId, stash) {
    if (stash) return { entry: stash, source: 'stash', guest: false };
    const local = LocalSaveService.exportSlot(slot);
    if (!local) return null;
    return { entry: local, source: 'slot', guest: local.owner !== userId };
  }

  apply(slot, candidate, cloudEntry, meta, plan, userId, busy = false) {
    const cloudRev = cloudEntry?.rev ?? 0;
    const cloudHash = SaveBundle.hashSlot(cloudEntry);
    const base = meta.slots[slot] ?? { baseRev: 0, hash: null };
    const decision = this.decisions.get(slot);
    const action = candidate?.guest
      ? this.guestAction(candidate, cloudEntry, cloudHash, decision)
      : this.accountAction(candidate, cloudRev, cloudHash, base, decision);

    if (action === 'none') return;
    if (busy && (action === 'conflict' || action === 'download')) return;
    if (action === 'conflict') {
      plan.conflicts.push({
        slot,
        kind: candidate?.guest ? 'guest' : candidate?.source === 'stash' ? 'stash' : 'account',
        local: candidate ? SaveBundle.summary(candidate.entry) : null,
        cloud: SaveBundle.summary(cloudEntry),
      });
      return;
    }
    if (action === 'settle') {
      meta.slots[slot] = { baseRev: cloudRev, hash: cloudHash };
      this.finishCandidate(slot, candidate, userId);
      return;
    }
    if (action === 'download') {
      meta.slots[slot] = { baseRev: cloudRev, hash: cloudHash };
      if (candidate?.source === 'stash') {
        LocalSaveService.removeStash(userId, slot);
        return;
      }
      if (cloudEntry?.record) LocalSaveService.importSlot(slot, cloudEntry, userId);
      else LocalSaveService.clearSlot(slot);
      plan.changedSlots.push(slot);
      return;
    }
    const rev = cloudRev + 1;
    const entry = candidate ? SaveBundle.slotEntry(candidate.entry, rev) : SaveBundle.tombstone(rev);
    const hash = SaveBundle.hashSlot(entry);
    plan.uploads[slot] = entry;
    plan.after.push((target) => {
      target.slots[slot] = { baseRev: rev, hash };
      this.finishCandidate(slot, candidate, userId);
    });
  }

  guestAction(candidate, cloudEntry, cloudHash, decision) {
    if (!cloudEntry || cloudEntry.deleted) return 'upload';
    if (SaveBundle.hashSlot(candidate.entry) === cloudHash) return 'settle';
    if (decision === 'local') return 'upload';
    if (decision === 'cloud') return 'download';
    return 'conflict';
  }

  accountAction(candidate, cloudRev, cloudHash, base, decision) {
    const localHash = candidate ? SaveBundle.hashSlot(candidate.entry) : base.hash ? SaveBundle.deletedHash : null;
    const localChanged = localHash !== base.hash;
    const cloudChanged = cloudRev > base.baseRev;
    if (!localChanged && !cloudChanged) return 'none';
    if (localChanged && !cloudChanged) return 'upload';
    if (!localChanged) return 'download';
    if (localHash === cloudHash) return 'settle';
    if (decision === 'local') return 'upload';
    if (decision === 'cloud') return 'download';
    return 'conflict';
  }

  finishCandidate(slot, candidate, userId) {
    if (!candidate) return;
    if (candidate.source === 'stash') LocalSaveService.removeStash(userId, slot);
    else if (candidate.guest) LocalSaveService.retagSlot(slot, userId);
  }

  mergeTutorial(cloud, meta, plan) {
    const local = LocalSaveService.exportTutorial();
    const localHash = SaveBundle.hashTutorial(local);
    const cloudHash = cloud ? SaveBundle.hashTutorial(cloud.progress) : null;
    const cloudRev = cloud?.rev ?? 0;
    const base = meta.tutorial ?? { baseRev: 0, hash: null };
    const localChanged = localHash !== base.hash;
    const cloudChanged = cloudRev > base.baseRev;
    if (!localChanged && !cloudChanged) return null;
    if (!localChanged) {
      LocalSaveService.importTutorial(cloud.progress);
      meta.tutorial = { baseRev: cloudRev, hash: cloudHash };
      plan.tutorialChanged = true;
      return null;
    }
    const merged = cloudChanged && cloud ? SaveSyncManager.unionTutorial(local, cloud.progress) : local;
    const mergedHash = SaveBundle.hashTutorial(merged);
    if (mergedHash !== localHash) {
      LocalSaveService.importTutorial(merged);
      plan.tutorialChanged = true;
    }
    if (mergedHash === cloudHash) {
      meta.tutorial = { baseRev: cloudRev, hash: cloudHash };
      return null;
    }
    const rev = cloudRev + 1;
    plan.after.push((target) => { target.tutorial = { baseRev: rev, hash: mergedHash }; });
    return { progress: merged, rev, updatedAt: Date.now() };
  }

  static unionTutorial(local, cloud) {
    return {
      simpleMode: local.simpleMode || cloud.simpleMode,
      finished: [...new Set([...local.finished, ...cloud.finished])],
      hidePrompt: local.hidePrompt || cloud.hidePrompt,
    };
  }

  notifyLocal(plan) {
    if (plan.changedSlots.length === 0 && !plan.tutorialChanged) return;
    this.onLocalChange({ slots: [...plan.changedSlots], tutorial: plan.tutorialChanged });
  }

  readRoot() {
    const root = LocalSaveService.readMeta();
    return root?.users && typeof root.users === 'object' ? root : { users: {} };
  }

  readMeta(userId) {
    const meta = this.readRoot().users[userId];
    return {
      rowVersion: meta?.rowVersion ?? null,
      slots: meta?.slots && typeof meta.slots === 'object' ? { ...meta.slots } : {},
      tutorial: meta?.tutorial ?? null,
      dirty: meta?.dirty === true,
    };
  }

  writeMeta(userId, meta) {
    const root = this.readRoot();
    root.users[userId] = { ...meta, dirty: root.users[userId]?.dirty === true };
    LocalSaveService.writeMeta(root);
  }
}
