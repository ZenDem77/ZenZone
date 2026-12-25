import { Ultimate } from './Ultimate.js';

export class Cinderfall extends Ultimate {
  land(clock, world) {
    this.world = world;
    super.land(clock, world);
    this.world = null;
  }

  affect(enemy) {
    this.player.elements.brand(enemy, this.settings.burnTime, this.world);
  }
}
