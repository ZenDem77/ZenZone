import { DAGGER_LIVE_WIRE } from '../../data/dagger/effects.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { FootSparks } from '../../effects/dagger/FootSparks.js';
import { Comfort } from '../../systems/Comfort.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ClassPassive } from './ClassPassive.js';

export class LiveWire extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.steps = 0;
  }

  get active() {
    return this.player.current.full;
  }

  get pace() {
    return this.active ? 1 + this.settings.move : 1;
  }

  get stretch() {
    return this.active ? 1 + this.settings.dash : 1;
  }

  live(world) {
    const { player } = this;
    const { stride, heading } = player.body.motion;
    const steps = Math.floor(stride / DAGGER_LIVE_WIRE.every);
    const stepped = steps !== this.steps;
    this.steps = steps;
    if (!stepped || !this.active || Comfort.reduceFlashes) return;
    const { back, apart } = DAGGER_LIVE_WIRE.foot;
    const behind = DaggerArt.ahead(player, heading + Math.PI, back);
    const foot = DaggerArt.ahead(behind, heading + Math.PI / 2, steps % 2 === 0 ? apart : -apart);
    world.effects.add(new FootSparks(foot, heading + Math.PI, { seed: DaggerArt.seed(), owner: player }));
  }

  status() {
    const { move, dash } = this.settings;
    return this.active ? { id: 'liveWire', values: { movePct: StatusSystem.percent(move), dashPct: StatusSystem.percent(dash) } } : null;
  }
}
