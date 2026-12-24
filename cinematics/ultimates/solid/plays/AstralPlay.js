import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';

const TAU = Math.PI * 2;

export class AstralPlay extends SolidPlay {
  plan() {
    const { gather, hum, flecks, trail, tip } = this.script;
    this.tip = Vec.add(Vec.scale(this.aim, tip.ahead), [0, tip.high, 0]);
    this.stars = this.many(gather.count, (random) => {
      const lift = random.range(0.05, 1.25);
      const angle = random.range(0, TAU);
      return { angle, lift, far: random.range(...gather.reach), delay: random.range(0, gather.delay), size: random.range(...gather.size) };
    });
    this.hum = this.planBits(hum.count);
    this.flecks = this.planBits(flecks.count);
    this.trail = this.planBits(trail.count);
    this.puffs = this.planBits(24);
    const { chain, drawnIn, ruin: { plough } } = this.script;
    this.bursts = chain.spots.map((ahead, index) => ({ at: Vec.scale(this.aim, ahead), from: chain.first + index * chain.gap, bits: this.planBits(chain.puffs) }));
    this.pulled = this.many(drawnIn.count, (random) => ({ angle: random.range(0, TAU), far: random.range(...drawnIn.reach), from: random.range(...drawnIn.from), size: random.range(...drawnIn.size), axis: [random.range(-1, 1), 1, random.range(-1, 1)], turn: random.range(0, 6) }));
    this.ploughed = this.many(plough.count, (random) => {
      const side = random.next() > 0.5 ? 1 : -1;
      const share = random.next();
      return { way: Vec.scale(this.right, side), far: random.range(0.2, 1.6), share, ahead: plough.long[0] + (plough.long[1] - plough.long[0]) * share, size: plough.size[0] + (plough.size[1] - plough.size[0]) * random.next() ** 3, up: random.range(...plough.up), out: random.range(...plough.out), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], turn: random.range(0, 6), spin: random.range(-plough.spin, plough.spin) };
    });
  }

  get base() {
    return [0, 0, 0];
  }

  stones(time, rocks, eye) {
    const { land } = this.beats;
    const { life, high } = this.script.drawnIn;
    const { fall, plough } = this.script.ruin;
    if (time < this.beats.strikes) return;
    if (time < land) {
      this.pulled.forEach(({ angle, far, from, size, axis, turn }) => {
        const t = Track.ramp(time, from, from + life);
        if (t <= 0 || t >= 1) return;
        const pull = t ** 2.6;
        const twist = angle + pull * 2.2;
        const flat = [this.tip[0] + Math.cos(twist) * far, high * Math.sin(Math.min(1, t * 2.4) * Math.PI / 2), this.tip[2] + Math.sin(twist) * far];
        const spot = Vec.mix(flat, this.tip, pull);
        if (Math.hypot(spot[0], spot[2]) > this.script.drawnIn.clear) rocks.add(spot, SolidPlay.slim(eye, spot, size) * (1 - pull * 0.8) * this.unveiled(eye, spot, time), axis, turn + t * 7);
      });
      return;
    }
    this.ploughed.forEach((stone) => this.hurl(rocks, [stone], { at: Vec.scale(this.aim, stone.ahead), from: land + stone.share * plough.speed, ...fall }, time, eye));
    this.pass(rocks, eye, time);
  }

  subject() {
    return this.tip;
  }

  isDrawn(time) {
    const { drawn } = this.script;
    return time >= drawn[0] && time < drawn[1];
  }

  charge(time) {
    return Track.smooth(time, 0.5, 1) * (time < this.beats.land ? 1 : 1 - Track.smooth(time, this.beats.land, 3.15));
  }

  gust(time) {
    return [this.tip[0], this.tip[2], this.at('gust', time), 0];
  }

  wave(time) {
    const [, , reach, power] = super.wave(time);
    return [this.tip[0], this.tip[2], reach, power];
  }

  foe(enemy, index, time) {
    if (time < this.beats.land) {
      const drawn = Track.smooth(time, 2.3, 2.84) * (this.hits(enemy) ? 1 : 0);
      return { lift: drawn * (0.25 + 0.1 * Math.sin(time * 21 + index * 2)), lean: drawn * 0.3 * (this.aim[0] < 0 ? -1 : 1) };
    }
    return this.toss(enemy, index, time, { ...this.script.ruin.toss, late: this.along(enemy) / this.script.hitStar.speed });
  }

  along(enemy) {
    return Math.max(0, Vec.dot(this.ground.place(enemy), this.aim));
  }

  lamps(time) {
    const { tip, far, color } = this.script.lamp;
    const power = Track.at(far, time);
    return [
      { at: time < this.beats.ink ? Vec.add(this.tip, [0, 1, 0]) : this.tip, power: Track.at(tip, time), color },
      { at: Vec.add(this.tip, this.aim, 7), power, color },
      { at: Vec.add(this.tip, this.aim, 17), power, color },
    ];
  }

  sky(time) {
    const { stars, band, tilt } = this.script.open;
    return { ...super.sky(time), uOpen: [Track.at(stars, time), Track.at(band, time)], uTilt: tilt };
  }

  air(time) {
    const { wide, power, charge, bound, length } = this.script.beam;
    return { uHeart: this.tip, uShaft: [Track.at(wide, time), Track.at(power, time), length, time < this.beats.ink ? 0 : Track.at(charge, time)], uAim: this.aim, uBound: bound };
  }

  lens(time, eye) {
    const spot = time < this.beats.strikes ? [0, 0.8, 0] : this.tip;
    return { ...super.lens(time), ...this.aimed(eye, spot), ...this.ring(eye, this.tip, time, this.script.ring) };
  }

  glows(time, streaks, eye, hero) {
    const { hum, flecks, star, beam } = this.script;
    this.float(streaks, this.hum, time, { ...hum, at: [0, 0, 0], share: Track.smooth(time, 0.3, 0.8) * (1 - Track.smooth(time, 3.05, 3.28)) });
    this.renderGather(time, streaks);
    if (this.isDrawn(time)) this.renderArrow(time, streaks, hero);
    const size = Track.at(this.inking || time < this.beats.strikes ? star.size : this.script.slow.star, time);
    const spot = time < this.beats.ink ? SolidPlay.bowPoints(hero).high : this.tip;
    if (size > 0.02) SolidPlay.star(streaks, eye, spot, size, star.color, time * 0.5, 8);
    if (time < this.beats.land) return;
    this.spray(streaks, this.flecks, time, { ...flecks, at: this.tip, from: this.beats.land, aim: this.aim, pull: 3 });
    this.renderShaft(time, streaks, beam.length);
    this.renderHoops(time, streaks);
    this.renderHelix(time, streaks, beam.length);
    this.renderHits(time, streaks, eye);
    this.bursts.forEach(({ at, from, bits }, index) => {
      const { life, size: reach, color } = this.script.chain;
      const age = (time - from) / life;
      if (age <= 0 || age >= 1) return;
      SolidPlay.star(streaks, eye, Vec.add(at, [0, 1.2, 0]), reach * (1 - age) ** 1.6, color, index * 0.6, 8);
      this.spray(streaks, bits, time, { ...flecks, at: Vec.add(at, [0, 0.4, 0]), from, speed: [10, 34], life: 0.4 });
    });
  }

  gleam(time, streaks) {
    const { rail, motes, drain } = this.script.slow;
    const hush = this.hush(time);
    const passed = this.tempo.since(time);
    for (let index = 0; index < rail.count; index++) {
      const age = (passed - rail.first - index * rail.gap) / rail.settle;
      if (age <= 0) continue;
      const fresh = 1 - Track.ease('out', Math.min(1, age));
      const heart = Vec.add(this.tip, this.aim, rail.ahead + index * rail.apart);
      SolidPlay.hoop(streaks, { at: heart, across: this.right, along: [0, 1, 0], reach: rail.reach * (1 + index * rail.widen) * (1 + fresh * 0.8), wide: rail.wide * (1 + fresh * 2), color: Vec.scale(rail.color, hush * (0.45 + fresh * 1.6)), seed: passed * 2.6 + index });
    }
    streaks.add(this.tip, Vec.add(this.tip, this.aim, rail.ahead + rail.apart * rail.count * Track.ramp(passed, rail.first, rail.first + rail.gap * rail.count)), rail.wide * 0.4, Vec.scale(rail.color, hush * 0.6), 0.7);
    const pull = hush * Track.smooth(passed, ...drain.grow);
    if (pull > 0) this.trail.concat(this.hum).forEach(({ angle, lift, speed, wide }) => {
      const flow = (passed * drain.rate * (0.6 + speed * 0.8) + speed * 7.3) % 1;
      const way = [Math.cos(angle) * Math.cos(lift * 1.4), Math.sin(lift * 1.4), Math.sin(angle) * Math.cos(lift * 1.4)];
      const far = (share) => 0.25 + drain.reach * (0.5 + speed * 0.5) * (1 - share ** 2);
      streaks.add(Vec.add(this.tip, way, far(Math.max(0, flow - drain.tail))), Vec.add(this.tip, way, far(flow)), 0.002, Vec.scale(drain.color, pull * Math.sin(flow * Math.PI)), 0.8, drain.wide * wide);
    });
    this.float(streaks, this.hum, passed, { ...this.script.hum, ...motes, at: Vec.scale(this.aim, 3), share: hush });
  }

  renderGather(time, streaks) {
    const { life, turn, tail, color } = this.script.gather;
    const share = this.progress(time);
    if (share < 0 || share > 1) return;
    this.stars.forEach(({ angle, lift, far, delay, size }) => {
      const at = (t) => {
        const twist = angle + t * turn;
        const reach = far * (1 - Track.ease('in', t));
        return Vec.add(this.tip, [Math.cos(twist) * reach * Math.cos(lift), Math.sin(lift) * reach, Math.sin(twist) * reach * Math.cos(lift)]);
      };
      const t = (share - delay) / life;
      if (t <= 0 || t >= 1) return;
      const points = Array.from({ length: 7 }, (_, step) => at(Math.max(0, t - tail * (1 - step / 6))));
      points.slice(1).forEach((point, step) => streaks.add(points[step], point, (size * step) / 6, Vec.scale(color, ((step + 1) / 6) ** 2 * Math.min(1, t * 5)), 0.8, (size * (step + 1)) / 6));
      streaks.add(points[6], Vec.add(points[6], [0, 0.01, 0]), size * 4, Vec.scale(color, 0.5), 1);
    });
  }

  renderArrow(time, streaks, hero) {
    const { string, arrow } = this.script;
    const { high, low } = SolidPlay.bowPoints(hero);
    const nock = Frame.carry(hero.model, this.hero(time, 0).grip.free);
    const front = Vec.add(nock, this.aim, arrow.reach);
    [high, low].forEach((end) => streaks.add(end, nock, string.width, string.color, 0.3));
    streaks.add(nock, front, arrow.width, arrow.color, 0.4, arrow.width * 0.6);
    [-1, 1].forEach((side) => streaks.add(front, Vec.add(Vec.add(front, this.aim, -0.34), [0, 0.13 * side, 0]), arrow.width * 0.8, arrow.color, 0.4, 0.004));
  }

  renderShaft(time, streaks, length) {
    const { width, color, halo, glow } = this.script.shaft;
    const wide = Track.at(this.inking ? width : this.script.slow.shaft, time);
    const front = Vec.add(this.tip, this.aim, length * Track.ramp(time, this.beats.land - 0.01, this.beats.land + 0.05));
    streaks.add(this.tip, front, wide * halo, Vec.scale(color, glow), 1);
    streaks.add(this.tip, front, wide, color, 0.6);
  }

  renderHoops(time, streaks) {
    const { count, gap, delay, size, life, color } = this.script.hoops;
    for (let index = 0; index < count; index++) {
      const age = (this.after(time) - index * delay) / life;
      if (age > 0 && age < 1) {
        const reach = size[0] + (size[1] - size[0]) * Track.ease('out', age) * (1 - index * 0.08);
        const heart = Vec.add(this.tip, this.aim, 1 + index * gap);
        const points = Array.from({ length: 41 }, (_, step) => Vec.add(Vec.add(heart, this.right, Math.cos((step / 40) * TAU) * reach), [0, Math.sin((step / 40) * TAU) * reach, 0]));
        streaks.path(points, 0.09 * (1 - age) + 0.012, Vec.scale(color, (1 - age) ** 1.6), 0.8);
      }
    }
  }

  renderHelix(time, streaks, length) {
    const { turns, reach, steps, width, color } = this.script.helix;
    const age = this.after(time) / 0.38;
    if (age <= 0 || age >= 1) return;
    [0, Math.PI].forEach((phase) => {
      const points = Array.from({ length: steps + 1 }, (_, step) => {
        const far = (step / steps) * length;
        const angle = phase + far * turns - time * 30;
        const wide = reach * (0.5 + age) * Math.min(1, far * 0.2);
        return Vec.add(Vec.add(Vec.add(this.tip, this.aim, far), this.right, Math.cos(angle) * wide), [0, Math.sin(angle) * wide, 0]);
      });
      streaks.path(points, width * (1 - age), Vec.scale(color, (1 - age) ** 1.5), 0.8);
    });
  }

  renderHits(time, streaks, eye) {
    const { size, life, speed, color } = this.script.hitStar;
    this.ultimate.targets.forEach((enemy, index) => {
      const age = (this.after(time) - this.along(enemy) / speed) / life;
      if (age > 0 && age < 1) SolidPlay.star(streaks, eye, this.ground.place(enemy, 0.9), size * (1 - age) ** 1.5, Vec.scale(color, 1 - age), index * 0.7, 8);
    });
  }

  dust(time, dust) {
    const { land } = this.beats;
    const { size, strength, life, heat } = this.script.trail;
    const age = (time - land) / life;
    this.blast(dust, this.puffs, time, { at: this.tip, from: land, life: 0.5, reach: 6, high: 1.6, size: 1.2, strength: 0.7, shell: 0.6 });
    this.surge(dust, time, this.script.ruin.surge);
    const { reach, high: tall } = this.script.chain;
    this.bursts.forEach(({ at, from, bits }) => this.blast(dust, bits, time, { at, from, life: 0.36, reach, high: tall, size: 1.6, strength: 0.85, shell: 0.6, heat: 2, cool: 3.4, fade: 1 }));
    if (age <= 0 || age >= 1) return;
    this.trail.forEach(({ speed, lift, wide, turn, seed, angle }) => {
      const side = Math.cos(angle) * (0.6 + Track.ease('out', age) * 2.6 * lift + 0.4);
      dust.add(Vec.add(Vec.add([0, 0.3 + Track.ease('out', age) * lift * 3, 0], this.aim, 2 + speed * 30), this.right, side), size * wide * (0.5 + age), this.script.colors.smoke, strength * Math.min(1, age * 12) * (1 - age), seed, { turn, stretch: 1.4, heat: heat * (1 - age) ** 4 });
    });
  }
}
