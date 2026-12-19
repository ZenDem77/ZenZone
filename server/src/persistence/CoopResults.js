import { CoopRewards } from '../rewards/CoopRewards.js';

export class CoopResults {
  constructor(characters, matches) {
    this.characters = characters;
    this.matches = matches;
  }

  async record({ bossId, result, participants }) {
    const won = result === 'win';
    const outcome = won ? 'win' : 'fail';
    if (won) await Promise.all(participants.map(({ userId, slot }) => this.characters.addCoopWin(userId, slot, bossId)));
    const rewards = won ? await CoopRewards.grant({ bossId, participants }) : [];
    const matchId = await this.matches.record('coop', { bossId, result, players: participants.length }, participants.map((participant) => ({ ...participant, outcome })));
    return { matchId, rewards };
  }
}
