import { createClient } from '@supabase/supabase-js';

export class AdminClient {
  static create({ supabaseUrl, serviceRoleKey }) {
    if (!serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is missing');
    return createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }

  static async selectAll(client, table, columns, pageSize = 1000) {
    const rows = [];
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await client.from(table).select(columns).range(from, from + pageSize - 1);
      if (error) throw new Error(`${table}: ${error.message}`);
      rows.push(...data);
      if (data.length < pageSize) return rows;
    }
  }
}
