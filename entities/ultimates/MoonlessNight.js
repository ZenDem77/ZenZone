import { Ultimate } from './Ultimate.js';

export class MoonlessNight extends Ultimate {
  land(clock, world) {
    super.land(clock, world);
    this.player.body.rest();
    this.player.fillMoon();
    this.player.scroll?.onNight(clock);
  }
}
