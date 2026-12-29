import { PASH_SOLID } from '../../../data/pash/solid.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { BreathPlay } from './BreathPlay.js';

const { winds: WINDS, colors: COLORS } = PASH_SOLID;
const TAU = Math.PI * 2;

export class OneFingerPlay extends BreathPlay {
  constructor(...parts) {
    super(...parts);
    this.lines = this.many(WINDS.seed, WINDS.count, (random) => ({ angle: random.range(0, TAU), far: random.range(...WINDS.wide), start: random.next(), speed: random.range(...WINDS.speed), long: random.range(...WINDS.long) }));
  }

  tumble(time) {
    const { skip } = this.beats;
    return time < skip ? 0 : Math.abs(this.scene.body.spin) - 0.22;
  }

  splashes() {
    const { hit, skip } = this.beats;
    return super.splashes().map((ring) => (Math.abs(ring.at - hit) < 0.05 ? { ...ring, at: skip } : ring));
  }

  winds(time) {
    const { fist } = this.script;
    const opacity = this.at(fist.opacity, time);
    if (opacity <= 0.003) return [];
    return [{ kind: 'storm', at: this.local([fist.aside, fist.high, this.at(fist.ahead, time)]), aim: this.aim, size: this.at(fist.size, time), long: fist.long, opacity, speed: 2.4, worn: this.at(fist.worn, time), bright: this.at(fist.bright, time) }];
  }

  stream(time, streaks, amount, { from, long, back, color, size = WINDS.size, room = 0 }) {
    if (amount <= 0.01) return;
    this.lines.forEach(({ angle, far, start, speed, long: tail }) => {
      const run = (start * long + time * speed) % long;
      const ahead = back ? from - run : from + run;
      const edge = Math.min(1, run / 3, (long - run) / 3) * amount;
      const [side, high] = [Math.cos(angle) * (far + room), 1.5 + Math.sin(angle) * (far + room) * 0.7];
      if (edge <= 0 || high < 0.05) return;
      const points = [0, 0.5, 1].map((share) => this.local([side * (1 - share * 0.05), high, ahead + (back ? 1 : -1) * tail * share]));
      streaks.add(points[0], points[1], size, Vec.scale(color, edge), 0.7);
      streaks.add(points[1], points[2], size, Vec.scale(color, edge * 0.6), 0.7, size * 0.2);
    });
  }

  glows(time, streaks, pash) {
    super.glows(time, streaks);
    this.stream(time, streaks, this.at(this.script.pulling, time), { from: 26, long: 26, back: true, color: Vec.scale(COLORS.hot, 0.55) });
    const { opacity } = this.script.fist;
    this.stream(time, streaks, this.at(opacity, time), { from: 3, long: 44, back: false, color: Vec.scale(COLORS.hot, 1.5), size: 0.05, room: 4.5 });
    const power = this.at(this.script.finger, time);
    if (power <= 0.01) return;
    const tip = pash.tip();
    streaks.add(tip, Vec.add(tip, [0, 0.001, 0]), 0.05 + power * 0.07, Vec.scale(COLORS.hot, 2.4 * power), 0.4);
    streaks.add(tip, Vec.add(tip, [0, 0.001, 0]), 0.22 + power * 0.4, Vec.scale(COLORS.glow, 0.7 * power), 1);
  }

  lamps(time, pash) {
    const power = this.at(this.script.finger, time);
    const wind = this.at(this.script.fist.opacity, time);
    return [{ at: pash.tip(), power: power * 1.1, color: COLORS.hot }, { at: this.local([1.5, 2.6, 3.2], this.spot), power: wind * 16, color: COLORS.hot }];
  }
}
