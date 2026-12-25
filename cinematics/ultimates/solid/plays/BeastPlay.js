import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Track } from '../../../worldEnd/Track.js';
import { BeastModel } from '../beasts/BeastModel.js';
import { SolidPlay } from '../SolidPlay.js';

const TAU = Math.PI * 2;

export class BeastPlay extends SolidPlay {
  hero(time, top) {
    return { ...super.hero(time, top), ring: Track.at(this.script.hero.ring, time) };
  }

  static bell(hero) {
    return hero.weapon.tip ? Frame.carry(hero.shell, hero.weapon.tip) : Frame.carry(hero.model, [0, 2, 0]);
  }

  facing(way) {
    return Math.atan2(-way[0], -way[2]);
  }

  charge(time) {
    return Track.smooth(time, 0.4, 1) * (1 - Track.smooth(time, 2.95, 3.2));
  }

  heat(time) {
    return this.script.heat ? this.at('heat', time) : 0;
  }

  sky(time) {
    const { gap, glow } = this.script.open;
    return { ...super.sky(time), uOpen: [Track.at(gap, time), Track.at(glow, time)] };
  }

  lens(time, eye) {
    return { ...super.lens(time), ...this.aimed(eye, time < this.beats.strikes ? [0, 1, 0] : this.subject(time)), ...this.ring(eye, this.heart, time, this.script.ring) };
  }

  renderRings(time, streaks, eye, hero) {
    const { times, life, reach, wide, color, count, gap } = this.script.bell;
    const at = BeastPlay.bell(hero);
    times.forEach((from) => Array.from({ length: count }, (_, index) => {
      const age = (time - from - index * gap) / life;
      if (age <= 0 || age >= 1) return;
      SolidPlay.hoop(streaks, { at, across: eye.right, along: eye.up, reach: reach * Track.ease('out', age), wide: wide * (1 - age * 0.6), color: Vec.scale(color, (1 - age) ** 1.5), seed: index * 2 + from });
    }));
    const fresh = Math.max(0, ...times.map((from) => (time >= from ? 1 - (time - from) / 0.3 : 0)));
    if (fresh > 0) SolidPlay.star(streaks, eye, at, 1.5 * fresh, color, 0.4, 8);
  }

  renderEcho(streaks, time, spotAt) {
    const { hoops } = this.script.slow;
    const hush = this.hush(time);
    const passed = this.tempo.since(time);
    Array.from({ length: hoops.count }, (_, index) => {
      const born = hoops.first + index * hoops.gap;
      const age = (passed - born) / hoops.life;
      if (age <= 0 || age >= 1) return;
      const reach = hoops.reach[0] + (hoops.reach[1] - hoops.reach[0]) * Track.ease('out', age);
      SolidPlay.hoop(streaks, { at: spotAt(this.tempo.at(born), age), across: hoops.across ?? [1, 0, 0], along: hoops.along ?? [0, 0, 1], reach, wide: hoops.wide * (1 - age * 0.7), color: Vec.scale(hoops.color, hush * (1 - age) ** 1.4), seed: index * 2.1 });
    });
  }

  planPlough(plough) {
    return this.many(plough.count, (random) => {
      const side = random.next() > 0.5 ? 1 : -1;
      const share = random.next();
      return { way: Vec.scale(this.right, side), far: random.range(...plough.wide), share, ahead: plough.long[0] + (plough.long[1] - plough.long[0]) * share, size: plough.size[0] + (plough.size[1] - plough.size[0]) * random.next() ** 3, up: random.range(...plough.up), out: random.range(...plough.out), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], turn: random.range(0, 6), spin: random.range(-plough.spin, plough.spin) };
    });
  }

  static gallop(phase, reach, jaw = 0.35) {
    return {
      ...BeastModel.gait(phase, reach),
      head: { pitch: -0.16 + 0.12 * Math.sin(phase + 1.2) },
      jaw: { pitch: -jaw * (0.7 + 0.3 * Math.sin(phase)) },
      tail: { pitch: 0.2 + 0.24 * Math.sin(phase - 0.8), yaw: 0.12 * Math.sin(phase * 0.5) },
    };
  }

  static circle(count, reach, turn = 0) {
    return Array.from({ length: count }, (_, index) => {
      const angle = turn + (index / count) * TAU;
      return [Math.cos(angle) * reach, 0, Math.sin(angle) * reach];
    });
  }
}
