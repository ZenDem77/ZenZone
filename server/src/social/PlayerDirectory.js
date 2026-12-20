import { AdminClient } from '../persistence/AdminClient.js';

export class PlayerDirectory {
  constructor(db) {
    this.db = db;
    this.entries = new Map();
  }

  async load() {
    const [profiles, stats] = await Promise.all([
      AdminClient.selectAll(this.db, 'profiles', 'user_id, username'),
      AdminClient.selectAll(this.db, 'player_stats', 'user_id, pvp_wins, pvp_losses'),
    ]);
    const byUser = new Map(stats.map((row) => [row.user_id, row]));
    this.entries.clear();
    profiles.forEach((row) => this.entries.set(row.user_id, PlayerDirectory.entry(row, byUser.get(row.user_id))));
  }

  async refresh(userId) {
    const [profile, stats] = await Promise.all([
      this.db.from('profiles').select('user_id, username').eq('user_id', userId).maybeSingle(),
      this.db.from('player_stats').select('user_id, pvp_wins, pvp_losses').eq('user_id', userId).maybeSingle(),
    ]);
    if (profile.error) throw new Error(`profiles: ${profile.error.message}`);
    if (!profile.data) {
      this.entries.delete(userId);
      return null;
    }
    const entry = PlayerDirectory.entry(profile.data, stats.data);
    this.entries.set(userId, entry);
    return entry;
  }

  static entry(profile, stats) {
    return { userId: profile.user_id, username: profile.username, wins: stats?.pvp_wins ?? 0, losses: stats?.pvp_losses ?? 0 };
  }

  get(userId) {
    return this.entries.get(userId) ?? null;
  }

  all() {
    return [...this.entries.values()];
  }
}
