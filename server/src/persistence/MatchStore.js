export class MatchStore {
  constructor(db) {
    this.db = db;
  }

  async record(mode, details, participants) {
    const { data, error } = await this.db.from('match_results')
      .insert({ mode, details, ended_at: new Date().toISOString() })
      .select('id')
      .single();
    if (error) throw new Error(`match_results: ${error.message}`);
    const rows = participants.map(({ userId, slot, outcome, stats }) => ({ match_id: data.id, user_id: userId, slot, outcome, stats }));
    const inserted = await this.db.from('match_participants').insert(rows);
    if (inserted.error) throw new Error(`match_participants: ${inserted.error.message}`);
    return data.id;
  }
}
