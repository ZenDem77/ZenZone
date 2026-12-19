export class PvpResults {
  constructor(stats, matches) {
    this.stats = stats;
    this.matches = matches;
  }

  static outcome(winnerId, userId) {
    if (winnerId === null) return 'draw';
    return winnerId === userId ? 'win' : 'loss';
  }

  async record({ mode, winnerId, reason, rounds, participants }) {
    if (winnerId !== null) await Promise.all(participants.map(({ userId }) => this.stats.addResult(userId, userId === winnerId)));
    const rows = participants.map(({ userId, slot, stats }) => ({ userId, slot, stats, outcome: PvpResults.outcome(winnerId, userId) }));
    return this.matches.record('pvp', { mode, winnerId, reason, rounds }, rows);
  }
}
