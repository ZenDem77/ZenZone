import { Vec } from '../../../worldEnd/solid/gl/Vec.js';

const UP = [0, 1, 0];

export class FallingHalf {
  constructor({ axes, at, points, size, floor = () => 0 }, { speed, spin }, settings) {
    Object.assign(this, { axes, at, points, speed, spin, floor, settings, heft: settings.heft * size });
    this.hits = [];
    this.ground = 0;
    this.quiet = 0;
  }

  static carry([x, y, z], [a, b, c]) {
    return Vec.add(Vec.add(Vec.scale(x, a), y, b), z, c);
  }

  static turned(axes, spin, step) {
    const rate = Vec.length(spin);
    if (rate < 1e-6) return axes;
    const way = Vec.scale(spin, 1 / rate);
    const [x, y] = axes.map((axis) => Vec.turn(axis, way, rate * step));
    const front = Vec.unit(Vec.cross(x, y));
    return [Vec.unit(x), Vec.cross(front, Vec.unit(x)), front];
  }

  step(step, time) {
    const { pull, calm, sink, brink } = this.settings;
    this.speed = Vec.add(this.speed, UP, -pull * step);
    this.at = Vec.add(this.at, this.speed, step);
    this.axes = FallingHalf.turned(this.axes, this.spin, step);
    this.quiet -= step;
    const arms = this.points.map((point) => FallingHalf.carry(this.axes, point));
    if (this.at[1] > -brink) this.ground = this.floor(this.at);
    let low = 0;
    let force = 0;
    arms.forEach((arm) => {
      const high = this.at[1] + arm[1] - this.ground;
      if (high >= 0) return;
      low = Math.min(low, high);
      force = Math.max(force, this.push(arm));
    });
    if (low === 0) return;
    this.at = Vec.add(this.at, UP, -low * sink);
    const rest = Math.exp(-calm * step);
    this.spin = Vec.scale(this.spin, rest);
    this.speed = [this.speed[0] * rest, this.speed[1], this.speed[2] * rest];
    this.note(force, time);
  }

  push(arm) {
    const { bounce, grip, soft } = this.settings;
    const own = () => Vec.add(this.speed, Vec.cross(this.spin, arm));
    const down = own()[1];
    if (down >= 0) return 0;
    const hold = (way) => 1 / (1 + Vec.dot(Vec.cross(arm, way), Vec.cross(arm, way)) / this.heft ** 2);
    const force = -(1 + (down < -soft ? bounce : 0)) * down * hold(UP);
    this.shove(arm, Vec.scale(UP, force));
    const slip = own().with(1, 0);
    const fast = Vec.length(slip);
    if (fast > 1e-5) {
      const way = Vec.scale(slip, 1 / fast);
      this.shove(arm, Vec.scale(way, -Math.min(grip * force, fast * hold(way))));
    }
    return force;
  }

  shove(arm, force) {
    this.speed = Vec.add(this.speed, force);
    this.spin = Vec.add(this.spin, Vec.cross(arm, force), 1 / this.heft ** 2);
  }

  note(force, time) {
    const { thud, gap } = this.settings;
    if (force < thud || this.quiet > 0) return;
    this.quiet = gap;
    this.hits.push({ at: [this.at[0], this.ground, this.at[2]], time, force });
  }
}
