import { MOON_RANKS } from '../data/moonglassScreen.js';

export class MoonRank {
  static limit({ ranks }, rank) {
    const { half, full, gold } = ranks ?? MOON_RANKS.times;
    return [null, null, half, full, gold][rank] ?? null;
  }

  static of(entry, time) {
    if (time === null) return 0;
    return [4, 3, 2].find((rank) => time <= MoonRank.limit(entry, rank)) ?? 1;
  }

  static look(rank) {
    return { lit: MOON_RANKS.lit[rank], gold: rank === MOON_RANKS.gold ? 1 : 0 };
  }

  static between(from, to, share) {
    const [one, other] = [MoonRank.look(from), MoonRank.look(to)];
    return { lit: one.lit + (other.lit - one.lit) * share, gold: one.gold + (other.gold - one.gold) * share };
  }
}
