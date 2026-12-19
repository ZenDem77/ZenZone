import { CONFIG } from '../../data/config.js';
import { SupabaseClient } from './SupabaseClient.js';
import { DbError } from './DbError.js';

export class ProfileService {
  static get table() {
    return SupabaseClient.client?.from(CONFIG.online.tables.profiles) ?? null;
  }

  static isValidUsername(username) {
    const { minLength, maxLength, pattern } = CONFIG.online.username;
    return typeof username === 'string' && username.length >= minLength && username.length <= maxLength && new RegExp(pattern).test(username);
  }

  static async getProfile(userId) {
    return ProfileService.call(async (table) => {
      const { data, error } = await table.select('user_id, username, created_at').eq('user_id', userId).maybeSingle();
      return error ? ProfileService.failure(error) : { ok: true, profile: data ?? null, error: null };
    });
  }

  static async isUsernameAvailable(username) {
    if (!ProfileService.isValidUsername(username)) return { ok: false, available: false, error: 'usernameInvalid' };
    return ProfileService.call(async (table) => {
      const { data, error } = await table.select('user_id').ilike('username', ProfileService.escapeLike(username)).limit(1);
      return error ? ProfileService.failure(error) : { ok: true, available: data.length === 0, error: null };
    });
  }

  static async createProfile(userId, username) {
    if (!ProfileService.isValidUsername(username)) return { ok: false, profile: null, error: 'usernameInvalid' };
    return ProfileService.call(async (table) => {
      const { data, error } = await table.insert({ user_id: userId, username }).select('user_id, username, created_at').single();
      return error ? ProfileService.failure(error) : { ok: true, profile: data, error: null };
    });
  }

  static async deleteAccount() {
    const client = SupabaseClient.client;
    if (!client) return { ok: false, error: 'unavailable' };
    try {
      const { error } = await client.rpc(CONFIG.online.rpc.deleteAccount);
      return error ? { ok: false, error: DbError.id(error) } : { ok: true, error: null };
    } catch (error) {
      return { ok: false, error: DbError.id(error) };
    }
  }

  static escapeLike(text) {
    return text.replace(/[\\%_]/g, '\\$&');
  }

  static async call(action) {
    const table = ProfileService.table;
    if (!table) return { ok: false, error: 'unavailable' };
    try {
      return await action(table);
    } catch (error) {
      return ProfileService.failure(error);
    }
  }

  static failure(error) {
    const id = DbError.id(error);
    const mapped = { duplicate: 'usernameTaken', invalid: 'usernameInvalid' }[id] ?? id;
    return { ok: false, error: mapped };
  }
}
