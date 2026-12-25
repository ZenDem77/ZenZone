import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';
import { BeastPlay } from './BeastPlay.js';

export class MountainPlay extends BeastPlay {
  plan() {
    const { pins, flecks, motes, puffs } = this.script;
    const struck = this.ground.foes.filter((enemy) => this.hits(enemy)).slice(0, pins.count).map((enemy) => ({ at: this.ground.place(enemy), wide: pins.ring + enemy.radius * 0.02 }));
    const spare = this.many(pins.count - struck.length, (random, index) => {
      const angle = index * 2.4 + random.range(0, 0.6);
      const far = random.range(...pins.reach);
      return { at: Vec.add(this.heart, [Math.cos(angle) * far, 0, Math.sin(angle) * far]), wide: pins.ring };
    });
    this.pins = [...struck, ...spare].map((pin, index) => ({ ...pin, from: pins.first + index * pins.gap, bend: ((index % 3) - 1) * 2.2 }));
    this.flecks = this.planBits(flecks.count);
    this.motes = this.planBits(motes.count);
    this.puffs = this.planBits(puffs.count);
  }

  subject(time) {
    return time < this.beats.land - 0.21 ? this.heart : Vec.add(this.heart, [0, this.high(time) + 1, 0]);
  }

  high(time) {
    return Math.max(this.script.paw.high.at(-1)[1], Track.at(this.script.paw.high, time));
  }

  beasts(time) {
    return time < this.beats.strikes - 0.02 && time < 1.5 ? { bear: this.rising(time) } : { bear: this.rearing(time), paw: this.falling(time) };
  }

  rising(time) {
    const { behind, scale, rise, sink, opens } = this.script.titan;
    const share = Track.ease('out', Track.ramp(time, ...rise));
    if (share <= 0) return [];
    const open = Track.smooth(time, opens, opens + 0.1);
    return [{ at: [0.6, -sink * (1 - share) - 1.4, -behind], yaw: Math.PI, scale, eyes: open * 1.5, line: 0.35, joints: { head: { pitch: -0.62 + share * 0.14, yaw: 0.06 * Math.sin(time * 2) }, jaw: { pitch: -0.3 * open } } }];
  }

  rearing(time) {
    const { back, big, rear, gone } = this.script.titan;
    if (time > gone || time < rear[0]) return [];
    const share = Track.ease('out', Track.ramp(time, ...rear));
    return [{
      at: Vec.add(Vec.scale(this.aim, -back), [0, -0.4, 0]), yaw: this.aimYaw, pitch: 0.12 + share * 0.5, scale: big, pivot: [0, 0, 0.8], eyes: 1.6, line: 0.35,
      joints: { head: { pitch: -0.3 - share * 0.75 }, jaw: { pitch: -0.75 * share }, frontRight: { pitch: 0.3 + share * 1.9 }, frontLeft: { pitch: 0.1 + share * 0.5 }, backLeft: { pitch: -share * 0.5 }, backRight: { pitch: -share * 0.5 } },
    }];
  }

  falling(time) {
    const { scale, sway, fade, heat } = this.script.paw;
    if (time < 2.5) return [];
    const press = 0.12 * Track.pulse(time, 2.9, 2.925, 3.04);
    const calm = 1 - Track.smooth(time, 2.86, 2.9);
    return [{
      at: Vec.add(this.heart, [0, this.high(time), 0]), yaw: this.aimYaw + sway * Math.sin(time * 9) * calm, pitch: 0.16 * calm, scale, stretch: [1 + press, 1 - press, 1 + press], heat: Track.at(heat, time), line: 0.45,
      fade: 1 - Track.smooth(time, ...fade), light: 0.75 * Track.smooth(time, fade[0], fade[1]),
    }];
  }

  foe(enemy, index, time) {
    if (time < this.beats.land) return { lift: Math.abs(Math.sin(time * 40 + index * 2)) * 0.05 * Track.smooth(time, 2.1, 2.3), lean: 0 };
    return this.toss(enemy, index, time, this.script.ruin.toss);
  }

  lamps(time, hero) {
    const { under, hero: near, color } = this.script.lamp;
    const bell = BeastPlay.bell(hero);
    return [
      { at: Vec.add(this.heart, [0, Math.max(1.2, Math.min(9, this.high(time) - 1.4)), 0]), power: Track.at(under, time), color },
      { at: [bell[0], bell[1], bell[2] + 0.4], power: Track.at(near, time), color },
    ];
  }

  air(time) {
    const { reach, thick, high, beam, bound } = this.script.smoke;
    return { uHeart: this.heart, uShaft: [Track.at(reach, time), Track.at(thick, time), Track.at(high, time), Track.at(beam, time)], uAim: this.aim, uBound: bound };
  }

  floor(time) {
    const { reach, glow, wide } = this.script.crack;
    return { ...super.floor(time), uCrack: [this.heart[0], this.heart[2], Track.at(reach, time), Track.at(glow, time)], uRift: [wide, 0, 0, 0] };
  }

  inkStones(time, rocks) {
    if (time < this.beats.land) return;
    const age = time - this.beats.land;
    this.chunks.forEach((list) => list.forEach(({ way, far, size, up, out, axis, turn, spin }) => rocks.add(Vec.add(Vec.add(this.heart, way, far + 2 + out * age), [0, up * age * 0.4, 0]), size, axis, turn + spin * age)));
  }

  glows(time, streaks, eye, hero) {
    const { motes, flecks } = this.script;
    this.float(streaks, this.motes, time, { ...motes, at: time < this.beats.strikes ? [0, 0, -1] : this.heart, share: Track.smooth(time, 0.3, 0.8) * (1 - Track.smooth(time, 3.05, 3.25)) });
    this.renderRings(time, streaks, eye, hero);
    this.renderPins(time, streaks, eye, hero);
    this.spray(streaks, this.flecks, time, { ...flecks, at: Vec.add(this.heart, [0, 0.4, 0]), from: this.beats.land });
    const age = (time - this.beats.land) / 0.16;
    if (age >= 0 && age < 1) SolidPlay.star(streaks, eye, Vec.add(this.heart, [0, 1, 0]), 10 * (1 - age), flecks.color, 0.3, 8);
  }

  renderPins(time, streaks, eye, hero) {
    if (time < this.beats.strikes || time > this.beats.land + 0.05) return;
    const { flight, wide, color } = this.script.pins;
    const bell = BeastPlay.bell(hero);
    this.pins.forEach(({ at, from, bend, wide: reach }, index) => {
      const share = (time - from) / flight;
      if (share <= 0) return;
      const goal = Vec.add(at, [0, 0.5, 0]);
      const spot = (part) => Vec.add(Vec.add(Vec.mix(bell, goal, part), this.right, Math.sin(part * Math.PI) * bend), [0, Math.sin(part * Math.PI) * 2.2, 0]);
      if (share < 1.4) [0, 1, 2, 3].forEach((step) => {
        const head = Math.min(1, share - step * 0.1);
        const tail = Math.min(1, share - (step + 1) * 0.1);
        if (tail > 0 && tail < 1) streaks.add(spot(tail), spot(head), 0.02, Vec.scale(color, 1.6 - step * 0.35), 0.9, wide * (1 - step * 0.2));
      });
      if (share < 1) return;
      const since = time - from - flight;
      const shut = 1 + 1.4 * Math.exp(-since * 26);
      const beat = 0.75 + 0.25 * Math.sin(time * 22 + index);
      [0.12, 0.62].forEach((high, tier) => SolidPlay.hoop(streaks, { at: Vec.add(at, [0, high + 0.3 * tier * Math.exp(-since * 8), 0]), across: [1, 0, 0], along: [0, 0, 1], reach: reach * shut * (1 - tier * 0.16), wide: 0.035, color: Vec.scale(color, beat * (tier ? 0.6 : 1)), seed: index + tier, steps: 28 }));
      if (since < 0.12) SolidPlay.star(streaks, eye, goal, 1.6 * (1 - since / 0.12), color, index, 6);
    });
  }

  gleam(time, streaks) {
    const { motes } = this.script.slow;
    const passed = this.tempo.since(time);
    this.renderEcho(streaks, time, (moment, age) => Vec.add(this.heart, [0, Math.max(0.3, this.high(time) - 0.5 - age * 3.4), 0]));
    this.float(streaks, this.motes, passed, { ...this.script.motes, ...motes, at: this.heart, share: this.hush(time) });
  }

  dust(time, dust) {
    this.blast(dust, this.puffs, time, { at: this.heart, from: this.beats.land, ...this.script.puffs });
    this.surge(dust, time, this.script.ruin.surge);
  }
}
