import { ClassPassive } from './ClassPassive.js';

export class Guardian extends ClassPassive {
  attach() {
    this.player.beasts.bond();
    this.player.beasts.pace = { bear: this.settings.every };
  }

  detach() {
    this.player.beasts.unbond();
    this.player.beasts.pace = {};
  }

  update(clock, world) {
    if (!this.player.beasts.guardian && this.player.alive) this.player.callGuardian(world);
  }
}
