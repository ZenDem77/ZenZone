import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { KiyoWake } from './KiyoWake.js';

const { parting: PARTING } = KIYO_FEEL;

export class KiyoParting {
  constructor(lake, player) {
    Object.assign(this, { lake, kind: 'parting', look: { sound: 'kiyoParting' }, age: 0, wake: new KiyoWake(PARTING.trail), stations: [], bubbles: [], eyes: null });
    this.angle = Math.atan2(player.y - lake.y, player.x - lake.x);
    this.reach = Math.max(0, lake.radiusAt(this.angle) - PARTING.from);
  }

  get alive() {
    return this.age < PARTING.time;
  }

  get center() {
    const { lake, angle, reach } = this;
    return { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach };
  }

  get crest() {
    return this.center;
  }

  update(dt, { player }) {
    const { lake } = this;
    this.age += dt;
    const turn = Math.atan2(player.y - lake.y, player.x - lake.x) - this.angle;
    this.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-0.7 * dt));
    const shore = lake.radiusAt(this.angle) - PARTING.stop;
    const arrived = this.reach >= shore;
    this.reach = Math.min(shore, this.reach + PARTING.speed * dt);
    this.wake.update(dt, this.center, PARTING.strength, { width: PARTING.width, on: !arrived });
  }
}
