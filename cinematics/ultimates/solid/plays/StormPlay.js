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
    const { boulders, gash, ruin } = this.script;
    this.puffs.push(...this.planBits(14));
    this.boulders = swept(boulders).map((boulder) => ({ ...boulder, from: this.random.range(...boulders.from) }));
    this.gashes = ruin.cuts.map(({ line: [from, to], from: at, grow }, index) => ({ line: [from, to].map(([x, z]) => Vec.add(this.heart, [x, 0, z])), at, grow, bits: this.planBits(gash.count * (index > 3 ? 3 : 1)), big: index > 3 }));
    const { crawl } = this.script.slow;
    this.leaders = crawl.turns.map((turn, index) => StormPlay.leader(new SeededRandom(this.settings.art.seed + 60 + index), turn, crawl));
    this.bolts = bolts.map((entry, index) => ({ ...entry, points: StormPlay.fork(new SeededRandom(this.settings.art.seed + index), Vec.add(this.heart, [entry.x, 0, entry.z]), this.script.cloudHigh, bolt) }));
  }

  static leader(random, turn, { steps, sway, twigs }) {
    const main = Array.from({ length: steps + 1 }, (_, step) => ({ turn: turn + step * 0.11 + random.range(-sway, sway), share: step / steps, out: random.range(-0.25, 0.25) }));
    const limbs = Array.from({ length: twigs }, () => {
      const start = Math.floor(random.range(1, steps - 2));
      const side = random.next() > 0.5 ? 1 : -1;
      const limb = [{ ...main[start] }];
      for (let step = 1; step <= 4; step++) limb.push({ turn: limb.at(-1).turn + side * random.range(0.03, 0.16), share: limb.at(-1).share + random.range(0.01, 0.05), out: random.range(-0.3, 0.5) });
      return { start: start / steps, points: limb };
    });
    return { main, limbs };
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
    if (!this.hits(enemy)) return { lift: 0, lean: 0 };
    const { lift, lean, rate } = this.script.carry;
    const free = enemy.controlShare < 1 ? 0 : 1;
    const held = free * Track.smooth(time, 2.15, 2.6) * (1 - Track.ease('in', Track.ramp(time, 2.94, 3.14)));
    const higher = this.inking ? 1 : 1 + this.script.slow.raise * Track.smooth(this.tempo.since(time), 0, 1.3);
    const thrown = this.toss(enemy, index, time, this.script.ruin.toss);
    return { lift: Math.max(thrown.lift, held * lift * higher * (0.7 + 0.3 * Math.sin(time * rate + index * 2))), lean: thrown.lean + held * lean * Math.sin(time * rate * 0.8 + index) };
  }

  build(time) {
    const { crawl, glow } = this.script.slow;
    return this.hush(time) * glow * Track.ease('soft', Track.ramp(this.tempo.since(time), ...crawl.grow));
  }

  lamps(time, hero) {
    const { heart, high, hand, bolt, color } = this.script.lamp;
    const { power, x, z } = this.flash(time);
    return [
      { at: Vec.add(this.heart, [0, high, 0]), power: time < this.beats.ink ? 0 : Track.at(heart, time) * (1 + this.build(time)), color },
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
    return { uHeart: time < this.beats.ink ? Vec.add(this.heart, [0, 0, -4]) : this.heart, uShaft: [Track.at(wide, time), Track.at(thick, time), 0, Track.at(core, time) * (1 + this.build(time))], uAim: this.aim, uBound: bound, uBolt: this.bolt(time) };
  }

  stones(time, rocks, eye) {
    if (time < this.beats.ink) return;
    if (time < this.beats.land) {
      this.boulders.forEach(({ reach, high, rate, angle, size, axis, from }) => {
        const rise = Track.ease('soft', Track.ramp(time, from, from + 0.45));
        if (rise <= 0) return;
        const up = high * rise;
        const turn = angle + time * rate;
        const far = this.wide(time, up) * 0.95 + reach * 0.3;
        const spot = [this.heart[0] + Math.cos(turn) * far, up - size * 0.4, this.heart[2] + Math.sin(turn) * far];
        rocks.add(spot, SolidPlay.slim(eye, spot, size) * this.unveiled(eye, spot, time), axis, time * rate * 1.3);
      });
    }
    super.stones(time, rocks, eye);
    this.inkStones(time, rocks);
  }

  inkStones(time, rocks) {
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

  subject() {
    return Vec.add(this.heart, [0, 2, 0]);
  }

  gleam(time, streaks, eye) {
    const { crawl, line, motes } = this.script.slow;
    const hush = this.hush(time);
    const passed = this.tempo.since(time);
    const reach = Track.ease('soft', Track.ramp(passed, ...crawl.grow));
    const spot = ({ turn, share, out }) => {
      const high = crawl.high * (1 - share);
      const far = this.wide(time, high) * 0.95 + out;
      return [this.heart[0] + Math.sin(turn) * far, high + 0.05, this.heart[2] + Math.cos(turn) * far];
    };
    const trace = (points, power, wide) => {
      const seen = points.filter(({ share }) => share <= reach);
      streaks.path(seen.map(spot), wide, Vec.scale(crawl.color, power), 0.6);
      return seen;
    };
    if (reach > 0) this.leaders.forEach(({ main, limbs }, index) => {
      const power = hush * (0.75 + 0.25 * Math.sin(passed * 43 + index * 2));
      const seen = trace(main, power, crawl.wide);
      if (seen.length > 1) SolidPlay.star(streaks, eye, spot(seen.at(-1)), 0.7 * power, crawl.color, passed * 5);
      limbs.filter(({ start }) => start < reach).forEach(({ points }) => trace(points, power * 0.5, crawl.wide * 0.45));
    });
    const { cross } = this.script;
    [cross.turn, -cross.turn].forEach((turn, index) => {
      const drawn = Track.ease('out', Track.ramp(passed, line.first + index * line.gap, line.first + index * line.gap + line.life));
      if (drawn <= 0) return;
      const { heart, across, along } = StormPlay.crossing(this.heart, eye, turn, cross);
      const way = index ? -1 : 1;
      const at = (share) => Vec.add(Vec.add(heart, across, -Math.cos(share * Math.PI) * way), along, Math.sin(share * Math.PI));
      const points = Array.from({ length: 31 }, (_, step) => at((step / 30) * drawn));
      streaks.path(points, line.wide * (1.6 - 0.6 * drawn), Vec.scale(line.color, hush), 0.4);
      if (drawn < 1) SolidPlay.star(streaks, eye, points.at(-1), 1.2, line.color);
    });
    this.float(streaks, this.flecks, passed, { size: 0.014, color: crawl.color, ...motes, at: this.heart, share: hush });
  }

  dust(time, dust) {
    const { land } = this.beats;
    this.blast(dust, this.puffs, time, { at: this.heart, from: land, life: 0.44, reach: 18, high: 3.4, size: 2, strength: 0.85, shell: 0.72, heat: 0.5, cool: 5, fade: 1 });
    this.surge(dust, time, this.script.ruin.surge);
    const { life, reach, high, size, strength } = this.script.gash;
    if (time > this.beats.strikes) this.gashes.forEach(({ line: [from, to], at, grow, bits, big }) => bits.forEach(({ angle, speed, lift, wide, turn, seed }) => {
      const age = (time - at - speed * grow) / life;
      if (age <= 0 || age >= 1) return;
      const out = Track.ease('out', age) * (big ? 1.7 : 1);
      dust.add(Vec.add(Vec.mix(from, to, speed), [Math.cos(angle) * reach * out * 0.6, 0.2 + high * lift * out, Math.sin(angle) * reach * out * 0.6]), size * wide * (0.4 + out), big ? this.script.colors.smoke : this.script.colors.dust, strength * Math.min(1, age * 14) * (1 - age), seed, { turn: turn + age, stretch: 1.2, heat: big ? 1.1 * (1 - age) ** 4 : 0 });
    }));
    if (time < this.beats.ink || time > land) return;
    this.skirt.forEach(({ angle, speed, lift, wide, seed }) => {
      const turn = angle + time * (4 + speed * 3);
      const far = this.wide(time, 0) * (1.1 + speed * 1.4);
      dust.add([this.heart[0] + Math.cos(turn) * far, 0.4 + lift * 1.3, this.heart[2] + Math.sin(turn) * far], 1.1 * wide, this.script.colors.dust, 0.32, seed, { turn, stretch: 1.6 });
    });
  }
}
