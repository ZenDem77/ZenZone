import { Comfort } from '../../../../systems/Comfort.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Bolts } from '../../../worldEnd/solid/shapes/Bolts.js';
import { Track } from '../../../worldEnd/Track.js';

export class MoonBranches {
  constructor(play, settings) {
    Object.assign(this, { play, settings });
    const { seed, along, cut } = settings;
    this.cuts = play.cuts.map(({ at, heart, way, reach, index }) => ({ at, heart, power: 1 + index * cut.grow, bolt: Bolts.strike(seed + index, () => [Vec.add(heart, way, -along * reach), Vec.add(heart, way, along * reach)], cut) }));
    this.floor = null;
  }

  get rift() {
    const { seed, rift } = this.settings;
    this.floor ??= rift.spans.map(({ from, to, at }, index) => ({ at, bolt: Bolts.strike(seed + 40 + index, () => [from, to].map((share) => this.play.rift.spot(share, 0, rift.high)), rift) }));
    return this.floor;
  }

  static lit(age, { life, beat }) {
    if (age <= 0 || age >= life) return 0;
    return (1 - age / life) ** 1.6 * (0.62 + 0.38 * Math.cos(age * beat));
  }

  render(streaks, time, eye) {
    const { cut, rift, room, gone } = this.settings;
    if (time < gone) this.cuts.forEach(({ at, heart, power, bolt }) => {
      const near = Track.ramp(Vec.dot(Vec.sub(heart, eye.at), eye.forward), ...room);
      this.draw(streaks, bolt, cut, MoonBranches.lit(time - at, cut) * power * near);
    });
    if (time < rift.from) return;
    this.rift.forEach(({ at, bolt }) => this.draw(streaks, bolt, rift, MoonBranches.lit(time - at, rift)));
  }

  draw(streaks, bolt, { width, color, glow, power }, share) {
    if (share > 0.01) Bolts.draw(streaks, bolt, { width, color, glow, power: power * Comfort.flash(share) });
  }
}
