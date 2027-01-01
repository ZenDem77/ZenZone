const RULES = {
  win: { lasts: true, state: () => 'open' },
  time: { lasts: true, state: ({ need }, { time }) => (time > need ? 'failed' : 'open') },
  unhit: { lasts: true, state: ({ need }, { hitBy }) => (hitBy.has(need) ? 'failed' : 'open') },
  breath: { lasts: true, state: (_, { breaths }) => (breaths > 0 ? 'failed' : 'open') },
  answers: {
    count: ({ answers }) => answers,
    state: ({ need }, { answers, unanswered }) => (unanswered > 0 ? 'failed' : answers >= need ? 'met' : 'open'),
  },
  defends: { count: ({ defends }) => defends },
  stunHits: { count: ({ stunHits }) => stunHits },
};

export class ArenaStars {
  constructor({ stars }, player) {
    this.list = stars;
    this.player = player;
    this.before = player.counters.defends;
    this.facts = { time: 0, defends: 0, stunHits: 0, breaths: 0, answers: 0, unanswered: 0, hitBy: new Set() };
  }

  update({ time, stun }) {
    const { facts, player, before } = this;
    facts.time = time;
    facts.defends = player.counters.defends - before;
    facts.stunHits = Math.max(facts.stunHits, stun.hits);
  }

  noteHit(moveId) {
    this.facts.hitBy.add(moveId);
  }

  noteBreath() {
    this.facts.breaths += 1;
  }

  noteAnswer(answered) {
    this.facts[answered ? 'answers' : 'unanswered'] += 1;
  }

  count(index) {
    return RULES[this.list[index].kind].count?.(this.facts) ?? null;
  }

  stateOf(star) {
    const { count, state } = RULES[star.kind];
    if (state) return state(star, this.facts);
    return count(this.facts) >= star.need ? 'met' : 'open';
  }

  status() {
    return this.list.map((star) => this.stateOf(star));
  }

  result(won) {
    return this.list.map((star) => {
      const state = this.stateOf(star);
      return won && (state === 'met' || (RULES[star.kind].lasts === true && state === 'open'));
    });
  }
}
