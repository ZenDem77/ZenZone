import { SaveFormat } from '../../../systems/SaveFormat.js';
import { CharacterRows } from './CharacterRows.js';

export class CharacterStore {
  constructor(db) {
    this.db = db;
  }

  async list(userId) {
    const { data, error } = await this.db.from('characters').select('*').eq('user_id', userId).order('slot');
    if (error) throw new Error(`characters list: ${error.message}`);
    return data.map(CharacterRows.toRecord);
  }

  async get(userId, slot) {
    const { data, error } = await this.db.from('characters').select('*').eq('user_id', userId).eq('slot', slot).maybeSingle();
    if (error) throw new Error(`characters get: ${error.message}`);
    return data ? CharacterRows.toRecord(data) : null;
  }

  async create(userId, slot, classId) {
    if (!SaveFormat.slots.includes(slot)) throw new Error('invalid slot');
    const record = { ...SaveFormat.newRecord(classId), slot, coopBossesDefeated: {}, checkpoints: {}, updateNotice: false };
    if (!SaveFormat.isValid(record)) throw new Error('invalid class');
    const row = { user_id: userId, slot, ...CharacterRows.progressColumns(record), moment: null, revision: 1 };
    const { data, error } = await this.db.from('characters').upsert(row, { onConflict: 'user_id,slot' }).select('*').single();
    if (error) throw new Error(`characters create: ${error.message}`);
    return CharacterRows.toRecord(data);
  }

  async remove(userId, slot) {
    const { error } = await this.db.from('characters').delete().eq('user_id', userId).eq('slot', slot);
    if (error) throw new Error(`characters remove: ${error.message}`);
  }

  async addCoopWin(userId, slot, bossId) {
    const { data, error } = await this.db.from('characters').select('coop_bosses_defeated, revision').eq('user_id', userId).eq('slot', slot).maybeSingle();
    if (error) throw new Error(`characters coop read: ${error.message}`);
    if (!data) return false;
    const wins = { ...(data.coop_bosses_defeated ?? {}) };
    wins[bossId] = (wins[bossId] ?? 0) + 1;
    await this.write(userId, slot, { coop_bosses_defeated: wins, revision: data.revision + 1 });
    return true;
  }

  async write(userId, slot, columns) {
    const { error } = await this.db.from('characters').update(columns).eq('user_id', userId).eq('slot', slot);
    if (error) throw new Error(`characters write: ${error.message}`);
  }
}
