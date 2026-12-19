export class PlayerStatsStore {
  constructor(db) {
    this.db = db;
  }

  async addResult(userId, won) {
    const current = await this.db.from('player_stats').select('pvp_wins, pvp_losses').eq('user_id', userId).maybeSingle();
    if (current.error) throw new Error(`player_stats: ${current.error.message}`);
    const wins = (current.data?.pvp_wins ?? 0) + (won ? 1 : 0);
    const losses = (current.data?.pvp_losses ?? 0) + (won ? 0 : 1);
    const { error } = await this.db.from('player_stats').upsert({ user_id: userId, pvp_wins: wins, pvp_losses: losses }, { onConflict: 'user_id' });
    if (error) throw new Error(`player_stats: ${error.message}`);
    return { wins, losses };
  }
}
