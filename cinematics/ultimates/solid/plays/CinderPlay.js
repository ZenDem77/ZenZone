import { Comfort } from '../../../../systems/Comfort.js';
import { SeededRandom } from '../../../../render/SeededRandom.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';
import { BeastPlay } from './BeastPlay.js';
import { BookPlay } from './BookPlay.js';
import { StormPlay } from './StormPlay.js';

export class CinderPlay extends BookPlay {
  plan() {
    super.plan();
    const { pebbles, bolts, bolt, trail, meteor, cloudHigh } = this.script;
    this.way = Vec.unit(this.local(meteor.way, [0, 0, 0]));
    this.trail = this.planBits(trail.count);
    this.pebbles = pebbles.list.map(([side, ahead, from, size]) => ({ at: this.local([side, 0, ahead], this.heart), from, size, bits: this.planBits(pebbles.puffs), sparks: this.planBits(pebbles.sparks) }));
    this.bolts = bolts.map(({ at, side, ahead }, index) => {
      const foot = this.local([side, 0, ahead], this.heart);
      return { at, foot, points: StormPlay.fork(new SeededRandom(this.settings.art.seed + 80 + index), foot, cloudHigh, bolt) };
    });
  }

  isFar(time) {
    return time < 1.5;
  }

  center(time) {
    const { high, far } = this.script.meteor;
    if (this.isFar(time)) return Track.at(far.at, time);
    const up = Track.at(high, time);
    return Vec.add(Vec.add(this.heart, [0, up, 0]), [this.way[0], 0, this.way[2]], Math.max(0, up - high.at(-3)[1]) / this.way[1]);
  }

  subject(time) {
    return time < this.beats.land - 0.2 ? this.heart : Vec.add(this.center(Math.min(time, this.beats.land)), [0, -1.5, 0]);
  }

  lit(time) {
    const { lit, glow } = this.script.meteor;
    return this.hush(time) > 0.02 || time > this.tempo.start ? Track.at(lit, this.tempo.since(time)) : glow;
  }

  form(time) {
    const { scale, far, spin, fade, burn } = this.script.meteor;
    const distant = this.isFar(time);
    if (distant ? time < far.from : time < this.beats.strikes || time > fade[1]) return null;
    const turn = time * spin;
    return {
      uModel: Frame.turned({ at: this.center(time), yaw: turn, pitch: turn * 0.6, scale: distant ? Track.at(far.scale, time) : scale }),
      uLit: distant ? far.lit : this.lit(time), uBurn: Track.at(burn, time), uFade: 1 - Track.smooth(time, ...fade), uWay: Vec.scale(this.way, -1),
    };
  }

  foe(enemy, index, time) {
    if (time < this.beats.land) return { lift: Math.abs(Math.sin(time * 40 + index * 2)) * 0.05 * Track.smooth(time, 2.1, 2.3), lean: 0 };
    return this.toss(enemy, index, time, this.script.ruin.toss);
  }

  flash(time) {
    const { life, power } = this.script.bolt;
    const now = this.bolts.findLast(({ at }) => time >= at && time < at + life);
    return now ? { now, power: Comfort.flash(power * (1 - (time - now.at) / life) ** 1.6) } : { power: 0 };
  }

  lamps(time, hero) {
    const { under, hero: near, bolt, color } = this.script.lamp;
    const { now, power } = this.flash(time);
    const middle = this.center(time);
    const low = Vec.add(middle, [0, -this.script.meteor.scale * 1.02, 0]);
    return [
      { at: [low[0], Math.max(0.7, low[1]), low[2]], power: this.isFar(time) ? 0 : Track.at(under, time) * (1 + 0.12 * Math.sin(time * 90)), color },
      { at: Vec.add(BeastPlay.bell(hero), [0, 0.3, 0.3]), power: Track.at(near, time), color },
      { at: now ? Vec.add(now.foot, [0, 5, 0]) : [0, 50, 0], power: power * bolt, color },
    ];
  }

  sky(time) {
    const { now, power } = this.flash(time);
    return { ...super.sky(time), uBolt: now ? [now.foot[0], now.foot[2], power, time] : [0, 0, 0, time] };
  }

  air(time) {
    const { reach, thick, high, fire, bound } = this.script.smoke;
    const { scale, far } = this.script.meteor;
    const size = this.isFar(time) ? Track.at(far.scale, time) : scale;
    return { uHeart: this.heart, uShaft: [Track.at(reach, time), Track.at(thick, time), Track.at(high, time), Track.at(fire, time)], uAim: this.way, uBolt: [...this.center(time), size], uBound: bound };
  }

  stones(time, rocks, eye) {
    const { flight, start } = this.script.pebbles;
    this.pebbles.forEach(({ at, from, size }, index) => {
      const share = (time - from) / flight;
      if (share <= -0.6 || share >= 1) return;
      const spot = Vec.add(at, this.way, start * (1 - share));
      rocks.add(spot, SolidPlay.slim(eye, spot, size), [1, index % 2, 0.4], time * 14 + index);
    });
    super.stones(time, rocks, eye);
  }

  inkStones(time, rocks) {
    this.chunks.forEach((list) => this.scatter(rocks, list, time, { at: this.heart, near: 2, rise: 0.4 }));
  }

  glows(time, streaks, eye, hero) {
    const { motes, bolt, pebbles } = this.script;
    this.renderBook(time, streaks, eye, hero);
    this.renderRings(time, streaks, eye, hero);
    this.float(streaks, this.motes, time, { ...motes, at: time < this.beats.strikes ? [0, 0, -1] : this.heart, share: Track.smooth(time, 0.3, 0.8) * (1 - Track.smooth(time, 3.05, 3.25)) });
    this.burst(time, streaks, eye);
    this.pebbles.forEach(({ at, from, size, sparks }) => {
      const land = from + pebbles.flight;
      const share = (time - from) / pebbles.flight;
      if (share > -0.6 && share < 1.25) {
        const head = Vec.add(at, this.way, pebbles.start * Math.max(0, 1 - share));
        const long = pebbles.tail * Math.min(1, 1.25 - Math.max(share, 0.25));
        streaks.add(Vec.add(head, this.way, long), head, 0.02, Vec.scale(pebbles.color, 0.5), 0.9, size * 1.5);
        streaks.add(Vec.add(head, this.way, long * 0.55), head, 0.01, pebbles.color, 0.7, size * 0.6);
      }
      this.spray(streaks, sparks, time, { ...pebbles.spray, color: pebbles.color, at: Vec.add(at, [0, 0.2, 0]), from: land });
      const age = (time - land) / 0.12;
      if (age >= 0 && age < 1) SolidPlay.star(streaks, eye, Vec.add(at, [0, 0.5, 0]), 2.4 * (1 - age), pebbles.color, from * 9, 6);
    });
    const { now, power } = this.flash(time);
    if (now) now.points.forEach((points, index) => streaks.path(points, bolt.width * (index ? 0.45 : 1), Vec.scale(bolt.color, power * (index ? 0.5 : 1)), 0.7));
  }

  gleam(time, streaks) {
    const { motes, lift } = this.script.slow;
    const { scale } = this.script.meteor;
    const passed = this.tempo.since(time);
    const hush = this.hush(time);
    this.renderEcho(streaks, time, (moment, age) => Vec.add(this.heart, [0, 0.25 + age * 1.2, 0]));
    this.float(streaks, this.motes, passed, { ...this.script.motes, ...motes, at: this.heart, share: hush });
    const middle = this.center(time);
    this.trail.slice(0, lift.count).forEach(({ angle, speed, late, wide, turn }) => {
      const share = (late + passed * lift.rate * (0.6 + speed)) % 1;
      const reach = lift.reach * (0.25 + 0.75 * speed);
      const flat = scale * 0.86 * speed;
      const spot = (at) => [middle[0] + Math.cos(angle + at * 0.5) * (reach + (flat - reach) * at), 0.05 + (Math.max(0.2, middle[1] - Math.sqrt(Math.max(0, scale ** 2 - flat ** 2)))) * at ** 1.4, middle[2] + Math.sin(angle + at * 0.5) * (reach + (flat - reach) * at)];
      streaks.add(spot(Math.max(0, share - 0.05)), spot(share), lift.size * wide * 0.4, Vec.scale(lift.color, hush * Math.sin(share * Math.PI) * (0.7 + 0.3 * Math.sin(turn + passed * 9))), 0.8, lift.size * wide);
    });
  }

  dust(time, dust) {
    const { land } = this.beats;
    const { trail, pebbles, puffs, colors, ruin } = this.script;
    this.comet(dust, this.trail, time, (moment) => Vec.add(this.center(Math.max(this.beats.strikes, moment)), this.way, this.script.meteor.scale * 0.5), trail);
    this.pebbles.forEach(({ at, from, bits }) => this.blast(dust, bits, time, { at, from: from + pebbles.flight, ...pebbles.puff, color: colors.smoke }));
    this.blast(dust, this.puffs, time, { at: this.heart, from: land, ...puffs });
    this.surge(dust, time, ruin.surge);
  }
}
