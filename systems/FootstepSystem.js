import { CONFIG } from '../data/config.js';
import { AMBIENCE } from '../data/sounds.js';

export class FootstepSystem {
  constructor() {
    this.reset();
  }

  get settings() {
    return CONFIG.audio.footsteps;
  }

  reset() {
    this.last = null;
    this.walked = 0;
    this.pinwheel = null;
  }

  update(world, player, clock) {
    const from = this.last ?? { x: player.x, y: player.y };
    const moved = Math.hypot(player.x - from.x, player.y - from.y);
    this.last = { x: player.x, y: player.y };
    if (moved === 0 || moved > this.settings.maxStep) return;
    this.passPinwheel(world, player);
    if (player.isDashing(clock) || player.forcedMove || player.floats) return;
    this.walked += moved;
    if (this.walked < this.settings.stride) return;
    this.walked -= this.settings.stride;
    this.step(world, player);
    if (player.stepSound) world.sound(player.stepSound);
  }

  step(world, player) {
    if (world.mirror?.step(player, world)) return;
    if (world.water.inWater(player)) {
      world.sound('stepWater');
      return;
    }
    const crossing = world.water.crossingAt(player);
    if (crossing) {
      if (crossing.type === 'bridge') world.sound('stepWood');
      else world.sound('stepArena');
      return;
    }
    world.sound(AMBIENCE[world.soundscape].step);
    const { radius, chance } = this.settings.rustle;
    if (world.map.visuals.grass.hasPlantNear(player, radius) && Math.random() < chance) world.sound('grassRustle');
  }

  passPinwheel(world, player) {
    const pinwheel = world.map.visuals.grass.pinwheelNear(player, this.settings.pinwheelRadius);
    if (pinwheel && pinwheel !== this.pinwheel) world.sound('pinwheel', { at: pinwheel });
    this.pinwheel = pinwheel;
  }
}
