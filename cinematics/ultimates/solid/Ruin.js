import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Track } from '../../worldEnd/Track.js';

const { most, taper } = SOLID_ULTIMATE.ruin;

export class Ruin {
  constructor({ bowls = [], cuts = [], turned = false, clear = 0 }, heart, aim) {
    this.bowls = bowls;
    this.cuts = cuts;
    this.clear = clear;
    this.heart = heart;
    this.turn = turned ? [aim[2], aim[0]] : [1, 0];
    this.reach = Math.max(0, ...bowls.map(({ at, wide }) => Math.hypot(...at) + wide), ...cuts.flatMap(({ line, wide }) => line.map((end) => Math.hypot(...end) + wide))) + SOLID_ULTIMATE.ruin.margin;
  }

  get stand() {
    return [this.heart[0], this.heart[2], ...this.turn];
  }

  place([side, ahead]) {
    const [cos, sin] = this.turn;
    return [this.heart[0] + side * cos + ahead * sin, this.heart[2] - side * sin + ahead * cos];
  }

  local([x, z]) {
    const [cos, sin] = this.turn;
    const [across, along] = [x - this.heart[0], z - this.heart[2]];
    return [across * cos - along * sin, across * sin + along * cos];
  }

  get main() {
    return this.cuts.reduce((most, cut) => (cut.wide > most.wide ? cut : most));
  }

  gapTo([x, , z]) {
    return Ruin.edge(this.main, this.local([x, z]));
  }

  opened(time) {
    return this.wounds.reduce((sum, wound) => sum + (time > wound.from ? Ruin.open(wound, time) : 0), 0);
  }

  static open({ from, grow }, time) {
    return Track.ease('out', Track.ramp(time, from, from + grow));
  }

  static narrow(share, blunt) {
    const start = Math.min(1, share / taper[0]);
    return Math.min(1, (1 - share) / taper[1]) ** 0.7 * (blunt ? 1 : start ** 0.7);
  }

  static edge({ at, wide, line, blunt }, [x, z]) {
    if (at) return Math.hypot(x - at[0], z - at[1]) - wide;
    const [[ax, az], [bx, bz]] = line;
    const [dx, dz] = [bx - ax, bz - az];
    const share = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * share, z - az - dz * share) - wide * Ruin.narrow(share, blunt);
  }

  get wounds() {
    return [...this.bowls, ...this.cuts];
  }

  at(time) {
    const bowls = new Float32Array(most.bowls * 4);
    const lines = new Float32Array(most.cuts * 4);
    const shapes = new Float32Array(most.cuts * 4);
    const begun = ({ from }) => time > from;
    const open = this.bowls.filter(begun);
    const split = this.cuts.filter(begun);
    open.forEach((bowl, index) => {
      const share = Ruin.open(bowl, time);
      bowls.set([...this.place(bowl.at), bowl.wide * share, bowl.deep * share], index * 4);
    });
    split.forEach((cut, index) => {
      const share = Math.max(0.02, Ruin.open(cut, time));
      const [from, to] = cut.line;
      lines.set([...this.place(from), ...this.place(from.map((value, axis) => value + (to[axis] - value) * share))], index * 4);
      shapes.set([cut.wide * (0.45 + 0.55 * share), cut.deep * share, cut.blunt ? 1 : 0, 0], index * 4);
    });
    return {
      uRuin: [this.heart[0], this.heart[2], this.reach, open.length + split.length ? 1 : 0], uDeepest: Math.max(0.1, ...open.map(({ deep }) => deep), ...split.map(({ deep }) => deep)),
      uBowls: { each: 4, all: bowls }, uCuts: { each: 4, all: lines }, uCutShapes: { each: 4, all: shapes }, uBowlCount: open.length, uCutCount: split.length,
    };
  }
}
