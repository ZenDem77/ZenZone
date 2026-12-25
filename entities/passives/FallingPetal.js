import { CONFIG } from '../../data/config.js';
import { KatanaArt } from '../../effects/katana/KatanaArt.js';
import { PetalDrift } from '../../effects/katana/PetalDrift.js';
import { ClassPassive } from './ClassPassive.js';

export class FallingPetal extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.charge = null;
    this.used = 0;
    this.driftUntil = -Infinity;
    this.drifted = false;
  }

  get left() {
    const { charging, chargeStartedAt } = this.player.heavy;
    if (!charging) return 0;
    if (chargeStartedAt !== this.charge) Object.assign(this, { charge: chargeStartedAt, used: 0, drifted: false });
    return this.settings.most - this.used;
  }

  takeDraw() {
    const { drifted } = this;
    this.drifted = false;
    return drifted;
  }

  drift(type, direction, clock, world) {
    const { player, settings } = this;
    if (!settings.hits.includes(type) || !player.heavy.charging || player.captor) return false;
    if (clock < this.driftUntil - CONFIG.loop.timeEpsilon) return true;
    const { left } = this;
    if (left <= 0) return false;
    this.used++;
    this.drifted = true;
    this.driftUntil = clock + settings.passes;
    this.slipAside(direction, clock, world, left === 1);
    player.scroll?.onDrift();
    return true;
  }

  slipAside(direction, clock, world, last) {
    const { player, settings } = this;
    const { step, ghosts, voice, slow, drift } = settings;
    const aside = this.wayOut(direction, world);
    const from = { x: player.x, y: player.y };
    const distance = player.freeDistance(aside, step.distance, world);
    const to = { x: from.x + aside.x * distance, y: from.y + aside.y * distance };
    world.effects.add(new PetalDrift(player, { direction, petal: player.body.petals.drop(), settings: drift, seed: KatanaArt.seed(), clock }));
    KatanaArt.rush(player, from, to, ghosts, world);
    player.body.lean(aside);
    player.startForcedMove(clock, aside, { ...step, distance }, { heavyDash: true });
    world.sound(voice.sound, { pitch: last ? voice.last : 1 });
    world.game.time.play([{ type: 'slow', ...slow }]);
  }

  wayOut({ x, y }, world) {
    const { player, settings } = this;
    const { distance } = settings.step;
    const sides = [{ x: -y, y: x }, { x: y, y: -x }];
    const worth = (side) => player.freeDistance(side, distance, world) + (side.x * player.moveInput.x + side.y * player.moveInput.y);
    return worth(sides[1]) > worth(sides[0]) ? sides[1] : sides[0];
  }
}
