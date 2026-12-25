import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';
import { BeastPlay } from './BeastPlay.js';

export class BookPlay extends BeastPlay {
  plan() {
    const { flecks, motes, puffs, sparks } = this.script;
    this.flecks = this.planBits(flecks.count);
    this.motes = this.planBits(motes.count);
    this.puffs = this.planBits(puffs.count);
    this.sparks = this.planBits(sparks.count);
  }

  floor(time) {
    const { reach, glow, wide } = this.script.crack;
    return { ...super.floor(time), uCrack: [this.heart[0], this.heart[2], Track.at(reach, time), Track.at(glow, time)], uRift: [wide, 0, 0, 0], uWet: this.at('wet', time) };
  }

  renderBook(time, streaks, eye, hero) {
    const { sparks } = this.script;
    const share = Track.at(sparks.share, time);
    if (share <= 0) return;
    const orb = BeastPlay.bell(hero);
    this.float(streaks, this.sparks, time, { ...sparks, at: orb, share });
    SolidPlay.star(streaks, eye, orb, (0.9 + 0.25 * Math.sin(time * 19)) * share, sparks.color, time * 0.8, 4);
  }

  burst(time, streaks, eye) {
    const { flecks } = this.script;
    this.spray(streaks, this.flecks, time, { ...flecks, at: Vec.add(this.heart, [0, 0.4, 0]), from: this.beats.land });
    const age = (time - this.beats.land) / 0.16;
    if (age >= 0 && age < 1) SolidPlay.star(streaks, eye, Vec.add(this.heart, [0, 1, 0]), 10 * (1 - age), flecks.color, 0.3, 8);
  }

  scatter(rocks, list, time, { at, near, rise }) {
    const age = time - this.beats.land;
    if (age < 0) return;
    list.forEach(({ way, far, size, up, out, axis, turn, spin }) => rocks.add(Vec.add(Vec.add(at, way, far + near + out * age), [0, up * age * rise, 0]), size, axis, turn + spin * age));
  }
}
