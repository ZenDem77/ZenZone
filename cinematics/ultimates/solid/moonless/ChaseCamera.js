import { Vec } from '../../../worldEnd/solid/gl/Vec.js';

export class ChaseCamera {
  constructor({ goals, from, to, steps, start }, { eye, look }) {
    this.from = from;
    this.to = to;
    this.step = (to - from) / steps;
    this.path = [];
    const body = { at: start.at, speed: [0, 0, 0] };
    const gaze = { at: start.look, speed: [0, 0, 0] };
    for (let index = 0; index <= steps; index++) {
      const time = from + index * this.step;
      const goal = goals.findLast((entry) => time >= entry.from) ?? goals[0];
      this.path.push({ at: body.at, look: gaze.at });
      ChaseCamera.pull(body, goal.at, eye, this.step);
      ChaseCamera.pull(gaze, goal.look, look, this.step);
    }
  }

  static pull(thing, goal, { rate, damp }, step) {
    const force = Vec.add(Vec.scale(Vec.sub(goal, thing.at), rate * rate), thing.speed, -2 * damp * rate);
    thing.speed = Vec.add(thing.speed, force, step);
    thing.at = Vec.add(thing.at, thing.speed, step);
  }

  shot(time) {
    const place = Math.min(this.path.length - 1, Math.max(0, (time - this.from) / this.step));
    const index = Math.min(this.path.length - 2, Math.floor(place));
    const share = place - index;
    const [a, b] = [this.path[index], this.path[index + 1]];
    return { at: Vec.mix(a.at, b.at, share), look: Vec.mix(a.look, b.look, share) };
  }
}
