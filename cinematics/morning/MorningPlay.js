import { MORNING } from '../../data/morning/script.js';
import { Vec } from '../worldEnd/solid/gl/Vec.js';
import { Track } from '../worldEnd/Track.js';
import { Highlands } from './Highlands.js';

export class MorningPlay {
  static view(time) {
    const { at, look, fov } = MORNING.shots.findLast(({ from }) => time >= from) ?? MORNING.shots[0];
    const { rate, sway } = MORNING.drift;
    const drift = (seed) => sway * (Math.sin(time * rate + seed) + 0.6 * Math.sin(time * rate * 1.73 + seed * 2.1));
    return { at: Vec.add(Track.at(at, time), [drift(0), drift(2) * 0.7, drift(4) * 0.5]), look: Vec.add(Track.at(look, time), [drift(5), drift(7) * 0.6, 0]), fov: Track.at(fov, time) };
  }

  static door(time) {
    return Track.at(MORNING.door.open, time);
  }

  static sun(time) {
    const { rise, toward: [x, z], light } = MORNING.sun;
    return { toward: Vec.unit([x, Track.at(rise, time), z]), light: Track.at(light, time) };
  }

  static pace(time) {
    const { along } = MORNING.hero;
    const [before, after] = [time - 0.04, Math.min(time + 0.04, MORNING.duration)];
    return time >= MORNING.duration ? 0 : Math.max(0, (Track.at(along, before) - Track.at(along, after)) / (after - before));
  }

  static turned(time) {
    const { turnAt, backAt, settle: { swing, rate, calm } } = MORNING.hero;
    const after = (end) => (time > end ? Math.sin((time - end) * rate) * Math.exp(-(time - end) * calm) * swing : 0);
    return Track.smooth(time, ...turnAt) - Track.smooth(time, ...backAt) + after(turnAt[1]) - after(backAt[1]);
  }

  static hero(time) {
    const { along, lean, breath, dip, cape } = MORNING.hero;
    const { from, step } = MORNING.prints;
    const z = Track.at(along, time);
    const pace = MorningPlay.pace(time);
    const walking = pace > 0;
    const trailing = [0.12, 0.3, 0.5, 0.75].reduce((sum, late) => sum + MorningPlay.pace(time - late) / 4, 0);
    const beat = ((-z - from) / step - 0.5) * Math.PI;
    const going = Math.min(1, pace);
    const x = Highlands.path(z);
    const turned = MorningPlay.turned(time);
    const lift = Math.abs(Math.sin(beat));
    const [ground, bob] = [Highlands.height(x, z), lift * 0.085 * going];
    const bend = Math.atan2(Highlands.path(z - 1) - x, 1);
    return { at: [x, ground + bob, z], ground, yaw: turned * Math.PI - bend * (1 - turned), walking, swing: Math.sin(beat) * going, pitch: -lean * pace, rise: 1 + Math.sin(time * breath.rate) * breath.deep * (1 - going) - (1 - lift) ** 3 * dip * going, wind: cape.rest + trailing * cape.pull + Math.sin(time * 0.9) * 0.05 + (trailing - pace) * cape.swing, shown: time >= along[0][0] && z < MORNING.prints.from };
  }

  static steps() {
    const { along } = MORNING.hero;
    const { from, step } = MORNING.prints;
    const landed = [];
    for (let time = along[0][0]; time < MORNING.duration; time += 1 / 60) {
      const index = Math.floor((-Track.at(along, time) - from) / step - 0.5);
      if (index < landed.length || index < 0) continue;
      const z = -(from + (index + 0.5) * step);
      landed.push({ time, at: Highlands.ground(Highlands.path(z) + (index % 2 ? 1 : -1) * MORNING.prints.side, z) });
    }
    return landed;
  }

  static companion(time) {
    const { shoulder, peek, ahead, spot, laughAt } = MORNING.snow;
    const hero = MorningPlay.hero(time);
    const out = Track.at(ahead, time);
    const [side, high, back] = shoulder;
    const lean = Track.at(peek, time);
    const turn = Math.cos(hero.yaw) < 0 ? -1 : 1;
    const beside = Vec.add(hero.at, [side * turn - lean * 0.15, high + lean * 0.3 + Math.sin(time * 2.1) * 0.07, back * turn]);
    const at = Vec.mix(beside, [spot[0], spot[1] + Math.sin(time * 1.7) * 0.1, spot[2]], out);
    const seen = time > 21.4 && time < laughAt;
    const face = time >= laughAt ? 'happy' : seen ? 'wide' : time > 12 && time < 18 ? 'sad' : 'open';
    const { notes, gap, wide } = MORNING.snow.chime;
    const glow = Array.from({ length: notes }, (_, index) => Math.exp(-(((time - laughAt - 0.1 - index * gap) / wide) ** 2))).reduce((sum, value) => sum + value, 0);
    return { at, face, glow, laugh: Track.pulse(time, laughAt, laughAt + 0.3, laughAt + 1.4), look: { x: seen ? 0.4 : 0, y: seen ? -0.6 : 0 }, shown: hero.shown };
  }

  static zen(time) {
    const { from, until, high, size, nod } = MORNING.zen;
    const dip = Math.sin(Math.PI * Track.ramp(time, nod.at, nod.at + nod.time));
    return { shown: time >= from && time <= until, at: [0, high - dip * nod.dip + Math.sin(time * 1.3) * 0.035, 0], size, dip, pitch: -dip * nod.bow, yaw: Math.sin(time * 0.8) * 0.03 };
  }

  static prints(time) {
    const { from, second } = MORNING.prints;
    const reached = -Track.at(MORNING.hero.along, time);
    return { first: Math.max(from, reached + 0.2), second: time >= second.from ? Math.max(reached - second.behind, 11.6) : 0 };
  }

  static feet(limit, step, aside = 0) {
    const { from, side } = MORNING.prints;
    const count = Math.max(0, Math.floor((limit - from) / step));
    return Array.from({ length: count }, (_, index) => {
      const z = -(from + (index + 0.5) * step);
      return Highlands.ground(Highlands.path(z) + aside + (index % 2 ? 1 : -1) * side, z);
    });
  }

  static folk(count, time) {
    const { at: [x, z], seats, size } = MORNING.fire;
    const { from, rate, hop } = MORNING.wave;
    return Array.from({ length: count }, (_, index) => {
      const angle = Math.PI * (1.08 - (1.16 * (index + 0.5)) / count) + Math.PI;
      const spot = Highlands.ground(x + Math.cos(angle) * seats * 1.15, z + Math.sin(angle) * seats * 0.8);
      const waving = index === count - 1 ? Track.smooth(time, from, from + 0.6) : 0;
      const [lean, sit] = [Math.sin(time * 0.9 + index * 1.9) * 0.035, Math.sin(time * 1.5 + index * 2.3) * 0.018];
      return { index, waving, sway: Math.sin(time * rate) * waving, at: Vec.add(spot, [0, size + sit + Math.abs(Math.sin(time * rate * 0.5)) * hop * waving, 0]), size, lean };
    });
  }
}
