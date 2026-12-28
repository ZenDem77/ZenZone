import { POISON } from '../data/kiyo/fight.js';

export class PoisonPart {
  static of(player) {
    const { hp, maxHp, poison } = player;
    if (poison.doses === 0) return null;
    const lost = Math.min(Math.max(0, hp - 1), maxHp * poison.share(poison.left));
    return lost > 0 ? { share: lost / maxHp, ...POISON.bar } : null;
  }
}
