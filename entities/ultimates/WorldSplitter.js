import { Ultimate } from './Ultimate.js';

export class WorldSplitter extends Ultimate {
  affect(enemy, clock) {
    enemy.applyStagger(clock, this.settings.stun * enemy.controlShare);
  }
}
