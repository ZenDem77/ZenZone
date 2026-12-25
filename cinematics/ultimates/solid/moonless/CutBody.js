import { Track } from '../../../worldEnd/Track.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { FallingHalf } from './FallingHalf.js';

const UP = [0, 1, 0];

export class CutBody {
  constructor({ rim, thick, plane, axes, at, scale, late = 0, floor = () => 0 }, settings) {
    const face = FallingHalf.carry(axes, plane);
    const upper = face[1] >= 0 ? 1 : -1;
    Object.assign(this, { axes, at, scale, plane, late, floor, settings, upper, clock: 0 });
    const over = Vec.scale(face, upper);
    const down = Vec.add(Vec.scale(over, over[1]), UP, -1);
    this.rate = settings.pull * Math.max(settings.leastSlope, Vec.length(down));
    this.way = Vec.unit(Vec.length(down) > 0.05 ? down : Vec.add(axes[2], UP, -0.1));
    const flat = Vec.unit(this.way.with(1, 0));
    this.tip = Vec.cross(UP, flat);
    this.flat = flat;
    this.off = settings.wait + late + Math.sqrt((2 * settings.reach * scale) / this.rate);
    this.halves = [upper, -upper].map((side) => this.part(CutBody.points(rim, thick, plane, side, settings.inset), side));
  }

  static points(rim, thick, [x, y, z], side, inset) {
    return [thick, 0, -thick].flatMap((deep) => {
      const round = rim.map((spot) => (deep ? [spot[0] * inset, spot[1] * inset] : spot));
      const over = ([a, b]) => side * (x * a + y * b + z * deep);
      return round.flatMap((spot, index) => {
        const next = round[(index + 1) % round.length];
        const [here, there] = [over(spot), over(next)];
        const cross = here * there < 0 ? [[spot[0] + ((next[0] - spot[0]) * here) / (here - there), spot[1] + ((next[1] - spot[1]) * here) / (here - there), deep]] : [];
        return here >= 0 ? [[...spot, deep], ...cross] : cross;
      });
    });
  }

  part(points, side) {
    const heart = points.length ? Vec.scale(points.reduce((sum, point) => Vec.add(sum, point), [0, 0, 0]), 1 / points.length) : [0, 0, 0];
    return { side, heart, points: points.map((point) => Vec.scale(Vec.sub(point, heart), this.scale)), body: null };
  }

  spotOf({ heart }) {
    return Vec.add(this.at, FallingHalf.carry(this.axes, Vec.scale(heart, this.scale)));
  }

  slid(age) {
    const { open, wait, opening } = this.settings;
    const own = Math.max(0, Math.min(age, this.off) - wait - this.late);
    return open * this.scale * Track.ease('out', Math.min(1, age / opening)) + 0.5 * this.rate * own * own;
  }

  drop(half, first) {
    const { settings, axes, way, flat, tip, off, rate, late } = this;
    const speed = first ? Vec.scale(way, rate * (off - settings.wait - late)) : Vec.scale(flat, -settings.recoil);
    const spin = Vec.scale(tip, first ? settings.tip : -settings.topple);
    return new FallingHalf({ axes, at: Vec.add(this.spotOf(half), way, first ? this.slid(off) : 0), points: half.points, size: this.scale, floor: this.floor }, { speed, spin }, settings);
  }

  advance(age) {
    const { off, settings: { step, follow } } = this;
    this.halves.forEach((half, index) => {
      const from = off + (index ? follow : 0);
      if (age > from && !half.body) Object.assign(half, { body: this.drop(half, index === 0), clock: from });
      while (half.body && half.clock + step <= age) {
        half.clock += step;
        half.body.step(step, half.clock);
      }
    });
    this.clock = age;
  }

  poses(age) {
    if (age > this.clock) this.advance(age);
    return this.halves.map((half, index) => {
      const { body, heart, side } = half;
      const axes = body?.axes ?? this.axes;
      const at = body?.at ?? Vec.add(this.spotOf(half), this.way, index ? 0 : this.slid(age));
      return { side, axes, frame: CutBody.frame(axes, Vec.add(at, FallingHalf.carry(axes, Vec.scale(heart, -this.scale))), this.scale) };
    });
  }

  get hits() {
    return this.halves.flatMap(({ body }) => body?.hits ?? []);
  }

  static frame([x, y, z], at, scale) {
    return Frame.of({ at, x, y, z, scale });
  }
}
