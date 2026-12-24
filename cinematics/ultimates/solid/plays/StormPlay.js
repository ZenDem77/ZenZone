import { Comfort } from '../../../../systems/Comfort.js';
import { SeededRandom } from '../../../../render/SeededRandom.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';

export class StormPlay extends SolidPlay {
  plan() {
    const { arcs, flecks, grit, leaves, bolts, bolt } = this.script;
    this.arcList = this.planArcs(arcs);
    this.flecks = this.planBits(flecks.count);
    this.puffs = this.planBits(34);
    this.skirt = this.planBits(26);
    const swept = ({ count, reach, high, rate, size = [1, 1] }) => this.many(count, (random) => ({ reach: random.range(...reach), high: random.next() * high, rate: random.range(...rate), angle: random.range(0, Math.PI * 2), size: random.range(...size), axis: [random.range(-1, 1), 1, random.range(-1, 1)] }));
    this.grit = swept(grit);
    this.leaves = swept({ ...leaves, size: [1, 1] });
    this.bolts = bolts.map((entry, index) => ({ ...entry, points: StormPlay.fork(new SeededRandom(this.settings.art.seed + index), Vec.add(this.heart, [entry.x, 0, entry.z]), this.script.cloudHigh, bolt) }));
  }

  static fork(random, foot, high, { steps, rough }) {
    const main = [foot];
    for (let step = 1; step <= steps; step++) main.push(Vec.add(main.at(-1), [random.range(-rough, rough), high / steps, random.range(-rough, rough) * 0.6]));
    const limbs = [5, 8, 11].map((start) => {
      const limb = [main[start]];
      const side = random.next() > 0.5 ? 1 : -1;
      for (let step = 0; step < 5; step++) limb.push(Vec.add(limb.at(-1), [side * random.range(0.3, 1.8), -random.range(0.4, 1.6), random.range(-0.6, 0.6)]));
      return limb;
    });
    return [main, ...limbs];
  }

  flash(time) {
    const { life, power } = this.script.bolt;
    const now = this.bolts.findLast(({ at }) => time >= at && time < at + life);
    if (!now) return { power: 0, x: 0, z: 0 };
    const age = (time - now.at) / life;
    return { now, power: Comfort.flash(power * (1 - age) ** 1.6), x: this.heart[0] + now.x, z: this.heart[2] + now.z };
  }

  bolt(time) {
    const { power, x, z } = this.flash(time);
    return [x, z, power, time];
  }

  wide(time, high) {
    const wide = Track.at(this.script.cyclone.wide, time);
    return wide * (0.42 + high * 0.055 + high * high * 0.0028);
  }

  charge(time) {
    return Track.smooth(time, 0.5, 1) * (1 - Track.smooth(time, 2.95, 3.2));
  }

  foe(enemy, index, time) {
    if (!this.hits(enemy) || enemy.controlShare < 1) return { lift: 0, lean: 0 };
    const { lift, lean, rate } = this.script.carry;
    const held = Track.smooth(time, 2.15, 2.6) * (1 - Track.ease('in', Track.ramp(time, 2.92, 3.1)));
    return { lift: held * lift * (0.7 + 0.3 * Math.sin(time * rate + index * 2)), lean: held * lean * Math.sin(time * rate * 0.8 + index) };
  }

  lamps(time, hero) {
    const { heart, high, hand, bolt, color } = this.script.lamp;
    const { power, x, z } = this.flash(time);
    return [
      { at: Vec.add(this.heart, [0, high, 0]), power: time < this.beats.ink ? 0 : Track.at(heart, time), color },
      { at: SolidPlay.bowPoints(hero).high, power: hand * this.charge(time), color },
      { at: [x, 6, z], power: power * bolt, color },
    ];
  }

  sky(time) {
    const { reach, power } = this.script.open;
    return { ...super.sky(time), uOpen: [Track.at(reach, time), Track.at(power, time)], uBolt: this.bolt(time) };
  }

  gust(time) {
    const close = time < this.beats.strikes;
    return [close ? 0 : this.heart[0], close ? 0 : this.heart[2], this.at('gust', time), this.at('swirl', time)];
  }

  air(time) {
    const { wide, thick, core, bound } = this.script.cyclone;
    return { uHeart: time < this.beats.ink ? Vec.add(this.heart, [0, 0, -4]) : this.heart, uShaft: [Track.at(wide, time), Track.at(thick, time), 0, Track.at(core, time)], uAim: this.aim, uBound: bound, uBolt: this.bolt(time) };
  }

  stones(time, rocks) {
    if (time < this.beats.ink) return;
    const { land } = this.beats;
    this.grit.forEach(({ reach, high, rate, angle, size, axis }) => {
      const loose = Math.max(0, time - land);
      const turn = angle + Math.min(time, land) * rate;
      const far = this.wide(Math.min(time, land), high) * 0.75 + reach * 0.35 + loose * rate * 4;
      const up = high * Track.smooth(time, 1.9, 2.5) * (1 - 1.2 * loose) - 14 * loose * loose;
      rocks.add([this.heart[0] + Math.cos(turn) * far, Math.max(-size * 0.4, up), this.heart[2] + Math.sin(turn) * far], size, axis, time * rate);
    });
  }

  static crossing(heart, eye, turn, { reach, bend, high }) {
    const dir = Vec.add(Vec.scale(eye.right, Math.cos(turn)), [0, 1, 0], Math.sin(turn));
    const side = Vec.unit(Vec.cross(dir, eye.forward));
    return { heart: Vec.add(Vec.add(heart, [0, high, 0]), side, -bend * 0.5), across: Vec.scale(dir, reach), along: Vec.scale(side, bend) };
  }

  slashes(time, hero, eye) {
    const { arcs, dash, cross } = this.script;
    const dashes = this.settings.art.dashes.flatMap(({ at, turn }, index) => {
      const age = (this.progress(time) - at) / dash.life;
      if (age <= 0 || age >= 1) return [];
      return [{ ...StormPlay.crossing(this.heart, eye, turn > 1.57 ? turn - Math.PI : turn, dash), from: Math.PI, to: Math.PI * (1 - Track.ease('out', Math.min(1, age * 2.6))) + 0.01, wide: dash.wide * (1 - age), age: age * 0.7, seed: index * 7, power: dash.power * (1 - age * 0.4), cover: 0.4, lean: 1.2 }];
    });
    const cuts = [cross.turn, -cross.turn].flatMap((turn, index) => {
      const age = (this.after(time) - index * cross.delay) / cross.life;
      if (age <= 0 || age >= 1) return [];
      return [{ ...StormPlay.crossing(this.heart, eye, turn, cross), from: index ? 0 : Math.PI, to: (index ? 1 : -1) * Math.PI * Track.ease('out', Math.min(1, age * 5)) + (index ? 0 : Math.PI), wide: cross.wide * (1 - age * 0.5), age, seed: index * 11 + 3, power: cross.power * (1 - age * 0.6), cover: 0.5, lean: 1 }];
    });
    return [...this.arcs(time, this.arcList, arcs), ...dashes, ...cuts];
  }

  lens(time, eye) {
    return { ...super.lens(time), ...this.aimed(eye, time < this.beats.strikes ? [0, 0.8, 0] : Vec.add(this.heart, [0, 2, 0])), ...this.ring(eye, Vec.add(this.heart, [0, 2, 0]), time, this.script.ring) };
  }

  glows(time, streaks, eye) {
    const { flecks, leaves, bolt } = this.script;
    const close = time < this.beats.strikes;
    const share = Track.smooth(time, 0.25, 0.7) * (1 - Track.smooth(time, 3, 3.25));
    const loose = Math.max(0, time - this.beats.land);
    if (share > 0) this.leaves.forEach(({ reach, high, rate, angle }) => {
      const at = (moment) => {
        const turn = angle + moment * rate;
        const far = (close ? 0.8 + reach * 0.32 : this.wide(Math.min(moment, this.beats.land), high) * 0.8 + reach * 0.3) + loose * rate * 5;
        const heart = close ? [0, 0, 0] : this.heart;
        return [heart[0] + Math.cos(turn) * far, 0.15 + (close ? high * 0.3 : high) + 0.2 * Math.sin(moment * 5 + angle), heart[2] + Math.sin(turn) * far];
      };
      const thin = close ? 0.35 : 1;
      streaks.path([2, 1, 0].map((step) => at(time - step * leaves.tail * 0.5)), leaves.size * thin, Vec.scale(leaves.color, share), 0.9);
    });
    this.spray(streaks, this.flecks, time, { ...flecks, at: Vec.add(this.heart, [0, 1, 0]), from: this.beats.land });
    const { now, power } = this.flash(time);
    if (now) now.points.forEach((points, index) => streaks.path(points, bolt.width * (index ? 0.45 : 1), Vec.scale(bolt.color, power * (index ? 0.5 : 1)), 0.7));
    const age = this.after(time) / 0.16;
    if (age >= 0 && age < 1) SolidPlay.star(streaks, eye, Vec.add(this.heart, [0, 2.8, 0]), 5 * (1 - age), [2, 4, 4.4], 0.5);
  }

  dust(time, dust) {
    const { land } = this.beats;
    this.blast(dust, this.puffs, time, { at: this.heart, from: land, life: 0.5, reach: 15, high: 3, size: 1.9, strength: 0.55 });
    if (time < this.beats.ink || time > land) return;
    this.skirt.forEach(({ angle, speed, lift, wide, seed }) => {
      const turn = angle + time * (4 + speed * 3);
      const far = this.wide(time, 0) * (1.1 + speed * 1.4);
      dust.add([this.heart[0] + Math.cos(turn) * far, 0.4 + lift * 1.3, this.heart[2] + Math.sin(turn) * far], 1.1 * wide, this.script.colors.dust, 0.32, seed, { turn, stretch: 1.6 });
    });
  }
}
