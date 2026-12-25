import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';
import { BeastPlay } from './BeastPlay.js';
import { BookPlay } from './BookPlay.js';

export class StillwaterPlay extends BookPlay {
  plan() {
    super.plan();
    const { jets, spume, ruin: { plough }, surf: { profile } } = this.script;
    this.profile = { each: 2, all: new Float32Array(profile.flat()) };
    this.back = profile.slice(0, profile.findLastIndex(([ahead], index) => index > 0 && ahead > profile[index - 1][0] && index < profile.length / 2) + 1);
    this.jets = this.many(jets.count, (random, index) => ({
      at: this.local([(index % 2 ? 1 : -1) * random.range(...jets.side), 0, jets.long[0] + (jets.long[1] - jets.long[0]) * (index / (jets.count - 1))], [0, 0, 0]),
      from: jets.first + index * jets.gap, high: random.range(...jets.high), bits: this.planBits(jets.puffs), drops: this.planBits(jets.drops),
    }));
    this.spume = this.planBits(spume.count);
    this.ploughed = this.planPlough(plough);
  }

  reached(time) {
    return Track.at(this.script.surf.ahead, time);
  }

  rise(time) {
    return Track.at(this.script.surf.rise, time);
  }

  sizes(time) {
    const { long, high, half } = this.script.surf;
    const rise = this.rise(time);
    return [long * (0.55 + 0.45 * rise), high * rise, half, 0];
  }

  lipSpot(time, side = 0) {
    const [long, high] = this.sizes(time);
    const [ahead, up] = this.script.surf.profile[Math.floor(this.script.surf.profile.length / 2)];
    return Vec.add(Vec.add(Vec.scale(this.aim, this.reached(time) + ahead * long), this.right, side), [0, up * high, 0]);
  }

  subject(time) {
    return Vec.add(Vec.scale(this.aim, this.reached(time) + 1.5), [0, Math.max(1, this.rise(time) * this.script.surf.high * 4.2), 0]);
  }

  isUp(time) {
    return time >= this.script.surf.from && time < this.beats.land + this.script.surf.life;
  }

  ice(time) {
    if (time < this.tempo.start) return 0;
    return Track.at(this.script.surf.ice, this.tempo.since(time));
  }

  form(time) {
    const { bow, claw, rough, flow, life, split } = this.script.surf;
    if (!this.isUp(time)) return null;
    const passed = time < this.tempo.start ? -1 : this.tempo.since(time);
    const calm = 1 - Track.smooth(passed, 0.2, 1.1);
    return {
      uWaveAt: Vec.scale(this.aim, this.reached(time)), uAim: this.aim, uWaveSize: this.sizes(time), uProfile: this.profile,
      uWaveLip: [bow, claw * Track.smooth(this.rise(time), 0.5, 1), rough, (Math.min(time, this.beats.land) + Math.max(0, Math.min(passed, 1.1)) * 0.05 * calm) * flow],
      uBreak: [Math.max(0, time - this.beats.land), life], uIce: this.ice(time), uSplitLine: passed > 0 ? Track.at(split, passed) : 0,
    };
  }

  height(ahead, side, time) {
    const [long, high, half] = this.sizes(time);
    const taper = Math.max(0, 1 - Math.abs(side / half) ** 3.2) ** 0.62;
    const spot = (ahead - this.reached(time) - (taper - 1) * this.script.surf.bow) / (long * (0.45 + 0.55 * taper));
    const { back } = this;
    if (Math.abs(side) >= half || spot <= back[0][0] || spot >= back.at(-1)[0]) return 0;
    const next = back.findIndex(([x]) => x > spot);
    const [[x0, y0], [x1, y1]] = [back[next - 1], back[next]];
    return Math.max(0, (y0 + ((y1 - y0) * (spot - x0)) / (x1 - x0)) * high * (0.12 + 0.88 * taper));
  }

  foe(enemy, index, time) {
    const at = this.ground.place(enemy);
    const carried = enemy.controlShare < 1 && !this.hits(enemy) ? 0 : 1;
    const high = this.isUp(Math.min(time, this.beats.land)) ? this.height(Vec.dot(at, this.aim), Vec.dot(at, this.right), Math.min(time, this.beats.land)) * carried : 0;
    const bob = 1 - this.hush(time);
    if (time < this.beats.land) return { lift: high > 0 ? high + 0.35 : 0, lean: high > 0 ? 0.32 * Math.sin(index * 2.1 + time * 9 * bob) : 0 };
    const thrown = this.toss(enemy, index, time, this.script.ruin.toss);
    const fall = 1 - Track.ease('in', Track.ramp(time, this.beats.land, this.beats.land + 0.24));
    return { lift: Math.max(high * fall, thrown.lift), lean: thrown.lean };
  }

  lamps(time, hero) {
    const { wave, hero: near, color } = this.script.lamp;
    const lip = this.lipSpot(time);
    return [
      { at: Vec.add(lip, [0, -lip[1] * 0.45, 0]), power: Track.at(wave, time), color },
      { at: Vec.add(BeastPlay.bell(hero), [0, 0.3, 0.3]), power: Track.at(near, time), color },
    ];
  }

  air(time) {
    const { wide, thick, long, cold, bound } = this.script.smoke;
    return { uHeart: this.heart, uShaft: [wide, Track.at(thick, time), Track.at(long, time), Track.at(cold, time)], uAim: this.aim, uBolt: [...Vec.scale(this.aim, this.reached(time) + 2), 0], uBound: bound };
  }

  stones(time, rocks, eye) {
    const { fall, plough } = this.script.ruin;
    const { land } = this.beats;
    if (time < land) return;
    const far = Vec.dot(this.heart, this.aim);
    this.ploughed.forEach((stone) => this.hurl(rocks, [stone], { at: Vec.scale(this.aim, stone.ahead), from: land + Math.abs(stone.ahead - far) * plough.speed, ...fall }, time, eye));
    super.stones(time, rocks, eye);
  }

  inkStones(time, rocks) {
    this.ploughed.forEach((stone) => this.scatter(rocks, [stone], time, { at: Vec.scale(this.aim, stone.ahead), near: 0, rise: 0.5 }));
  }

  glows(time, streaks, eye, hero) {
    const { motes, jets, spume } = this.script;
    this.renderBook(time, streaks, eye, hero);
    this.renderRings(time, streaks, eye, hero);
    this.float(streaks, this.motes, time, { ...motes, at: time < this.beats.strikes ? [0, 0, -1] : Vec.scale(this.heart, 0.7), share: Track.smooth(time, 0.3, 0.8) * (1 - Track.smooth(time, 3.05, 3.25)) });
    this.burst(time, streaks, eye);
    this.jets.forEach(({ at, from, high, drops }) => {
      this.spray(streaks, drops, time, { ...jets.spray, speed: [high * 1.4, high * 4.2], at: Vec.add(at, [0, 0.2, 0]), from, color: jets.color, aim: [0, 1.6, 0] });
      const age = (time - from) / jets.life;
      if (age > 0 && age < 1) SolidPlay.hoop(streaks, { at: Vec.add(at, [0, 0.08, 0]), across: [1, 0, 0], along: [0, 0, 1], reach: 0.6 + 2.6 * Track.ease('out', age), wide: 0.05 * (1 - age), color: Vec.scale(jets.color, 1 - age), seed: from * 7, steps: 26 });
    });
    if (!this.isUp(time) || time > this.beats.land || this.rise(time) < 0.3) return;
    const still = this.ice(time);
    this.spume.forEach(({ angle, speed, lift, wide, late, turn }) => {
      const side = (speed * 2 - 1) * this.script.surf.half * 0.92;
      const lip = this.lipSpot(time, side);
      const fly = (late + time * spume.rate) % 1;
      const spot = Vec.add(Vec.add(lip, this.aim, fly * spume.reach * lift), [Math.cos(angle) * 0.4, (0.5 + lift) * Math.sin(fly * 2.4) * 1.3 - fly * fly * 3.4 * lift, Math.sin(angle) * 0.4]);
      const glint = still > 0.5 ? 0.6 + 1.4 * Math.max(0, Math.sin(turn + this.tempo.since(time) * 5)) ** 8 : 0.8;
      streaks.add(spot, Vec.add(spot, [0, 0.05, 0]), spume.size * wide, Vec.scale(spume.color, glint * Math.sin(fly * Math.PI)), 0.9);
    });
  }

  gleam(time, streaks) {
    const { motes } = this.script.slow;
    const passed = this.tempo.since(time);
    this.renderEcho(streaks, time, (moment, age) => Vec.add(Vec.scale(this.aim, this.reached(time) + 3), [0, 0.15 + age * 0.3, 0]));
    this.float(streaks, this.motes, passed, { ...this.script.motes, ...motes, at: Vec.scale(this.aim, this.reached(time) + 4), share: this.hush(time) });
  }

  dust(time, dust) {
    const { land, strikes } = this.beats;
    const { jets, colors, puffs, ruin } = this.script;
    this.jets.forEach(({ at, from, high, bits }) => {
      const age = (time - from) / jets.life;
      if (age <= 0 || age >= 1) return;
      const out = Track.ease('out', age);
      bits.forEach(({ angle, speed, lift, wide, turn, seed }) => {
        const up = lift * high * out * (1 - age * age * 0.6);
        const far = jets.wide * (0.3 + 0.9 * lift * out) * speed;
        dust.add([at[0] + Math.cos(angle) * far, 0.2 + up, at[2] + Math.sin(angle) * far], jets.size * wide * (0.5 + out * 0.7), colors.dust, jets.strength * Math.min(1, age * 16) * (1 - age), seed, { turn, stretch: 0.7 });
      });
    });
    if (time > strikes && time < land && this.isUp(time)) this.spume.slice(0, 26).forEach(({ speed, lift, wide, turn, seed }) => {
      const side = (speed * 2 - 1) * this.script.surf.half;
      const foot = Vec.add(Vec.scale(this.aim, this.reached(time) + 3.6 + lift * 1.6), this.right, side);
      dust.add([foot[0], 0.3 + lift * 0.8, foot[2]], 0.9 * wide, colors.dust, 0.5 * this.rise(time) * (1 - 0.7 * this.ice(time)), seed, { turn, stretch: 1.5 });
    });
    this.blast(dust, this.puffs, time, { at: this.heart, from: land, ...puffs });
    this.surge(dust, time, ruin.surge);
  }
}
