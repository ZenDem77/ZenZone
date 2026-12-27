import { ClassSkill } from './ClassSkill.js';

export class Bloodletting extends ClassSkill {
  isReady() {
    return true;
  }

  get cooldown() {
    return 0;
  }

  cooldownRemaining() {
    return 0;
  }

  cooldownProgress() {
    return 1;
  }

  use(clock) {
    this.player.queue('cut', clock);
    return true;
  }

  tick(dt, clock, world) {
    this.update(dt, clock, world);
  }
}
