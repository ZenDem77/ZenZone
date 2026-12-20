import { CONFIG } from '../../data/config.js';

export class SupabaseClient {
  static client = null;
  static status = 'idle';
  static loading = null;

  static load() {
    if (!SupabaseClient.loading) SupabaseClient.loading = SupabaseClient.create();
    return SupabaseClient.loading;
  }

  static async create() {
    SupabaseClient.status = 'loading';
    try {
      const [envModule, library] = await SupabaseClient.withTimeout(Promise.all([
        SupabaseClient.importModule(CONFIG.online.envModule),
        SupabaseClient.importModule(CONFIG.online.vendorModule),
      ]));
      const env = envModule.ENV;
      if (!SupabaseClient.isValidEnv(env) || typeof library.createClient !== 'function') return SupabaseClient.fail();
      SupabaseClient.client = library.createClient(env.supabaseUrl, env.supabaseAnonKey, {
        auth: {
          flowType: CONFIG.online.authFlow,
          storageKey: CONFIG.online.storageKey,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
        db: { retry: CONFIG.online.libraryRetry },
      });
      SupabaseClient.env = env;
      SupabaseClient.status = 'ready';
      return SupabaseClient.client;
    } catch {
      return SupabaseClient.fail();
    }
  }

  static importModule(path) {
    return import(new URL(path, document.baseURI).href);
  }

  static withTimeout(promise) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), CONFIG.online.loadTimeout * 1000);
      promise.then((value) => {
        clearTimeout(timer);
        resolve(value);
      }, (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  static isValidEnv(env) {
    return Boolean(env) && typeof env.supabaseUrl === 'string' && env.supabaseUrl.startsWith('https://')
      && typeof env.supabaseAnonKey === 'string' && env.supabaseAnonKey.length > 0;
  }

  static fail() {
    SupabaseClient.client = null;
    SupabaseClient.status = 'unavailable';
    return null;
  }

  static get available() {
    return SupabaseClient.status === 'ready';
  }
}
