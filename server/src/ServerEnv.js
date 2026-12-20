import { CONFIG } from '../../data/config.js';

export class ServerEnv {
  static loadLocalFile() {
    try {
      process.loadEnvFile(new URL('../../.env', import.meta.url));
    } catch {
      return false;
    }
    return true;
  }

  static read(env = process.env) {
    const supabaseUrl = (env.SUPABASE_URL ?? '').replace(/\/+$/, '');
    if (!supabaseUrl.startsWith('https://')) throw new Error('SUPABASE_URL is missing or not https');
    return {
      supabaseUrl,
      jwtSecret: env.SUPABASE_JWT_SECRET || null,
      serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY || null,
      port: Number(env.PORT) || CONFIG.net.server.port,
    };
  }
}
