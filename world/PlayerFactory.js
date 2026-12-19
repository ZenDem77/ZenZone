import { MeleePlayer } from '../entities/MeleePlayer.js';
import { RangedPlayer } from '../entities/RangedPlayer.js';

const PLAYER_TYPES = { melee: MeleePlayer, ranged: RangedPlayer };

export class PlayerFactory {
  static create(classDef, x, y) {
    return new PLAYER_TYPES[classDef.id](classDef, x, y);
  }
}
