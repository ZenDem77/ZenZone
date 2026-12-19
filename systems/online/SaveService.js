import { CONFIG } from '../../data/config.js';
import { SupabaseClient } from './SupabaseClient.js';
import { DbError } from './DbError.js';

export class SaveService {
  static columns = 'data, version, updated_at';

  static get table() {
    return SupabaseClient.client?.from(CONFIG.online.tables.saves) ?? null;
  }

  static async loadCloud(userId) {
    return SaveService.withRetry(async (table) => {
      const { data, error } = await table.select(SaveService.columns).eq('user_id', userId).maybeSingle();
      if (error) return SaveService.failure(error);
      return { ok: true, row: data ? SaveService.toRow(data) : null, error: null };
    });
  }

  static async saveCloud(userId, bundle, expectedVersion) {
    return SaveService.withRetry(async (table) => {
      if (expectedVersion === null) {
        const { data, error } = await table.insert({ user_id: userId, data: bundle, version: 1 }).select(SaveService.columns).single();
        if (error) return DbError.id(error) === 'duplicate' ? SaveService.fail('conflict') : SaveService.failure(error);
        return { ok: true, row: SaveService.toRow(data), error: null };
      }
      const { data, error } = await table.update({ data: bundle, version: expectedVersion + 1 })
        .eq('user_id', userId).eq('version', expectedVersion).select(SaveService.columns);
      if (error) return SaveService.failure(error);
      if (data.length === 0) return SaveService.fail('conflict');
      return { ok: true, row: SaveService.toRow(data[0]), error: null };
    });
  }

  static saveOnUnload(userId, accessToken, bundle, expectedVersion) {
    const env = SupabaseClient.env;
    if (!env || !accessToken || !userId || expectedVersion === null) return false;
    const body = JSON.stringify({ data: bundle, version: expectedVersion + 1 });
    if (new Blob([body]).size > CONFIG.online.sync.keepaliveMaxBytes) return false;
    const url = `${env.supabaseUrl}/rest/v1/${CONFIG.online.tables.saves}?user_id=eq.${encodeURIComponent(userId)}&version=eq.${expectedVersion}`;
    try {
      fetch(url, {
        method: 'PATCH',
        keepalive: true,
        headers: {
          apikey: env.supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body,
      }).catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  static toRow(data) {
    return { data: data.data, version: data.version, updatedAt: data.updated_at };
  }

  static async withRetry(action) {
    const { requestRetries, requestRetryDelay } = CONFIG.online.sync;
    let result = SaveService.fail('unavailable');
    for (let attempt = 0; attempt <= requestRetries; attempt++) {
      const table = SaveService.table;
      if (!table) return SaveService.fail('unavailable');
      try {
        result = await action(table);
      } catch (error) {
        result = SaveService.failure(error);
      }
      if (result.ok || !DbError.isTransient(result.error) || attempt === requestRetries) return result;
      await new Promise((resolve) => setTimeout(resolve, requestRetryDelay * 1000 * (attempt + 1)));
    }
    return result;
  }

  static failure(error) {
    return SaveService.fail(DbError.id(error));
  }

  static fail(id) {
    return { ok: false, row: null, error: id };
  }
}
