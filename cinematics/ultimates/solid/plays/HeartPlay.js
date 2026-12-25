import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';
import { BeastPlay } from './BeastPlay.js';

const HERE = [0, 0, 0];

export class HeartPlay extends BeastPlay {
  plan() {
    const { flecks, motes, puffs, dashes, merge } = this.script;
    this.flecks = this.planBits(flecks.count);
    this.motes = this.planBits(motes.count);
    this.puffs = this.planBits(puffs.count);
    this.kick = this.planBits(16);
    this.threads = this.planBits(merge.threads);
    this.dashes = dashes.list.map(({ from, to, ...dash }) => {
      const start = this.local([from[0], 0, from[1]], HERE);
      const goal = this.local([to[0], 0, to[1]], HERE);
      return { ...dash, start, goal, way: Vec.unit(Vec.sub(goal, start)), end: dash.at + dashes.life };
    });
  }

  rise(time) {
    return Track.at(this.script.hero.high, time);
  }

  subject(time) {
    return [0, this.rise(time) + 1.2, 0];
  }

  lastDash(by, time) {
    return this.dashes.filter((dash) => dash.by === by).findLast(({ at }) => time >= at);
  }

  spotOf(dash, time) {
    return Vec.mix(dash.start, dash.goal, Track.ease('rest', Track.ramp(time, dash.at, dash.end)));
  }

  hero(time, top) {
    const base = super.hero(time, top);
    const dash = time < 2.66 ? this.lastDash('hero', time) : null;
    if (!dash || top > 0) return base;
    const [x, , z] = this.spotOf(dash, time);
    const on = Track.pulse(time, dash.at - 0.01, dash.at + 0.03, dash.end + 0.06);
    return { ...base, at: [x, base.at[1], z], yaw: this.facing(time < dash.end + 0.03 ? dash.way : this.aim), pitch: base.pitch * on };
  }

  beasts(time) {
    if (time < 1.5) return { bear: this.meeting(time) };
    return { bear: time < 2.72 && !this.passed(time) ? this.mauling(time) : [...this.merging(time), ...this.soul(time)] };
  }

  passed(time) {
    return this.tempo.since(time) > 0;
  }

  meeting(time) {
    const { from, at, walk, bow, yaw, scale } = this.script.meet;
    if (time < walk[0] - 0.02) return [];
    const share = Track.smooth(time, ...walk);
    const down = Track.smooth(time, ...bow);
    const stride = share * 9;
    const still = 1 - Track.smooth(time, walk[1] - 0.12, walk[1]);
    return [{
      at: Vec.add(Vec.mix(from, at, share), [0, 0.04 * Math.abs(Math.sin(stride)) * still, 0]), yaw, scale, eyes: 1 - down * 0.92, fade: Track.smooth(time, walk[0] - 0.02, walk[0] + 0.14), heat: 0.7 + down * 1.4,
      joints: { ...this.steps(stride, 0.42 * still), head: { pitch: -0.1 - down * 0.62 }, jaw: { pitch: 0 } },
    }];
  }

  steps(phase, reach) {
    const swing = (shift) => ({ pitch: Math.sin(phase + shift) * reach });
    return { frontLeft: swing(0), backRight: swing(0.4), frontRight: swing(Math.PI), backLeft: swing(Math.PI + 0.4) };
  }

  mauling(time) {
    const dash = this.lastDash('bear', time);
    if (!dash) return [];
    const at = this.spotOf(dash, time);
    const share = Track.ramp(time, dash.at, dash.end);
    const swing = Math.sin(share * Math.PI);
    const over = share >= 1;
    return [{
      at: Vec.add(at, [0, swing * 0.9, 0]), yaw: this.facing(over ? Vec.scale(at, -1) : dash.way), pitch: swing * 0.3, scale: 1.3, eyes: 1.5, heat: 1.6, light: 0.12,
      joints: { ...BeastPlay.gallop(share * 6 + 1, over ? 0.1 : 0.9), head: { pitch: -0.2 }, jaw: { pitch: -0.6 }, tail: undefined, frontRight: { pitch: 1.5 - share * 2.1 } },
    }];
  }

  merging(time) {
    const { from, run, glow, fade, high, scale, shrink } = this.script.merge;
    const passed = this.tempo.since(time);
    if (passed >= fade[1]) return [];
    const share = Track.smooth(passed, ...run);
    const start = this.local([from[0], 0, from[1]], HERE);
    const goal = [0, this.rise(time) + 0.2, 0];
    const at = Vec.add(Vec.mix(start, goal, share), [0, Math.sin(share * Math.PI) * high * 0.5, 0]);
    return [{
      at, yaw: this.facing(Vec.sub(goal, start)), pitch: 0.55 * Math.cos(share * Math.PI * 0.9), scale: scale - share ** 3 * (scale - shrink), stretch: [1 - share * 0.2, 1 - share * 0.15, 1 + Math.sin(share * Math.PI) * 0.25], eyes: 1.6, heat: 2.4, light: Track.smooth(passed, ...glow), fade: 1 - Track.smooth(passed, ...fade), line: 0.8,
      joints: { head: { pitch: 0.1 }, jaw: { pitch: -0.3 }, frontLeft: { pitch: 1.1 * share + 0.4 }, frontRight: { pitch: 1.3 * share + 0.2 }, backLeft: { pitch: -1.1 * share }, backRight: { pitch: -0.9 * share } },
    }];
  }

  soul(time) {
    const { born, grow, scale, back, fade, gone } = this.script.soul;
    const passed = this.tempo.since(time);
    if (passed < born || time > gone[1]) return [];
    const share = Track.ease('out', Track.ramp(passed, born, born + grow));
    const swept = this.inking ? 0 : Track.ease('out', Track.ramp(time, this.beats.land - 0.004, this.beats.land + 0.05));
    const shown = this.inking ? 1 : share * fade * (1 - Track.smooth(time, ...gone));
    if (shown < 0.05) return [];
    return [{
      at: Vec.add(Vec.scale(this.aim, -back + swept * 1.6), [0, this.rise(time) * 0.35 - 0.6, 0]), yaw: this.aimYaw, pitch: 1.02 - swept * 0.85, pivot: [0, 0, 0.8], scale: scale * (0.7 + 0.3 * share), eyes: 3, heat: 3, light: this.inking ? 0 : 0.72, fade: shown, line: 0.6,
      joints: { head: { pitch: -0.9 + swept * 0.7 }, jaw: { pitch: -0.75 }, frontLeft: { pitch: 1.9 * (1 - swept) - 0.4 * swept, roll: -0.45 * (1 - swept) }, frontRight: { pitch: 1.9 * (1 - swept) - 0.4 * swept, roll: 0.45 * (1 - swept) }, backLeft: { pitch: -0.7 }, backRight: { pitch: -0.7 } },
    }];
  }

  foe(enemy, index, time) {
    if (time >= this.beats.land) return this.toss(enemy, index, time, this.script.ruin.toss);
    const dash = this.dashes.findLast(({ at }) => time >= at);
    const since = dash ? time - dash.at - 0.05 : 1;
    const struck = since > 0 && since < 0.12 ? Math.sin((since / 0.12) * Math.PI) : 0;
    return { lift: struck * 0.32, lean: struck * 0.35 * (index % 2 ? 1 : -1) };
  }

  slashes(time) {
    const { claws, gap, size, wide, hold, power } = this.script.dashes;
    const swipes = this.dashes.flatMap(({ start, goal, way, at, tilt }) => {
      const age = (time - at - 0.03) / hold;
      if (age <= 0 || age >= 1) return [];
      const side = [-way[2], 0, way[0]];
      const lift = Vec.unit(Vec.add(Vec.scale(side, Math.cos(tilt)), [0, Math.abs(Math.sin(tilt)), 0]));
      const off = Vec.unit(Vec.cross(way, lift));
      const middle = Vec.add(Vec.mix(start, goal, 0.55), [0, 1.2, 0]);
      return this.rake({ middle, across: way, along: lift, off, claws, gap, size, wide, age, power, seed: at * 10 });
    });
    return [...swipes, ...this.rending(time)];
  }

  rake({ middle, across, along, off, claws, gap, size, wide, age, power, seed, long = size * 0.42 }) {
    return Array.from({ length: claws }, (_, index) => {
      const shift = (index - (claws - 1) / 2) * gap;
      const reach = 1 - Math.abs(index - (claws - 1) / 2) * 0.09;
      const head = Track.ease('out', Math.min(1, age * 2.6 + 0.12));
      return { heart: Vec.add(Vec.add(middle, off, shift), along, -long * 0.5), across: Vec.scale(across, size * reach), along: Vec.scale(along, long * reach), from: Math.PI * 0.94, to: Math.PI * (0.94 - 0.88 * head), wide: wide * (1 - age * 0.5), age: age * 0.85, seed: seed + index * 3.1, power: power * (1 - age * 0.5), cover: 0.6, lean: 1.8 };
    });
  }

  rending(time) {
    const { from, life, size, wide, claws, gap, power } = this.script.rend;
    const age = (time - from) / life;
    if (age <= 0 || age >= 1) return [];
    return [1, -1].flatMap((side) => {
      const across = Vec.unit(Vec.add(Vec.scale(this.right, side), [0, -0.86, 0]));
      const off = Vec.unit(Vec.add(Vec.scale(this.right, side * 0.86), [0, 1, 0]));
      return this.rake({ middle: Vec.add([0, 3, 0], this.aim, 1.6), across, along: this.aim, off, claws, gap, size, wide, age, power, seed: side * 7, long: 2.6 });
    });
  }

  lamps(time) {
    const { touch, core, color } = this.script.lamp;
    const [x, y, z] = this.script.meet.touch;
    return [
      { at: [x, y, z + 0.7], power: Track.at(touch, time), color },
      { at: [0, this.rise(time) + 1.6, 0], power: Track.at(core, time), color },
    ];
  }

  air(time) {
    const { high, shell, core, petals, power, bound } = this.script.bloom;
    return { uHeart: this.heart, uShaft: [Track.at(shell, time), Track.at(core, time), Track.at(petals, time), Track.at(power, time)], uAim: [0, Track.at(high, time), 0], uBound: bound };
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
    const { motes, flecks, meet } = this.script;
    this.float(streaks, this.motes, time, { ...motes, at: HERE, share: Track.smooth(time, 0.4, 0.9) * (1 - Track.smooth(time, 3.05, 3.25)) });
    this.renderRings(time, streaks, eye, hero);
    this.spray(streaks, this.flecks, time, { ...flecks, at: [0, 1, 0], from: this.beats.land });
    const glow = time < 1.5 ? Track.at(meet.glow, time) : 0;
    if (glow > 0) {
      const beat = 0.8 + 0.2 * Math.sin(time * 24);
      SolidPlay.star(streaks, eye, meet.touch, 1.1 * glow * beat, flecks.color, 0.2, 8);
    }
    this.renderTrails(time, streaks);
    const age = (time - this.beats.land) / 0.16;
    if (age >= 0 && age < 1) SolidPlay.star(streaks, eye, [0, 1.6, 0], 9 * (1 - age), flecks.color, 0.3, 8);
  }

  renderTrails(time, streaks) {
    const { life, trail } = this.script.dashes;
    this.dashes.forEach(({ start, goal, at }) => {
      const age = (time - at) / (life * 1.6);
      if (age <= 0 || age >= 1) return;
      const head = Track.ease('rest', Math.min(1, age * 1.6));
      const tail = Math.max(0, head - 0.5 * (1 - age));
      const side = Vec.unit([start[2] - goal[2], 0, goal[0] - start[0]]);
      this.kick.slice(0, 11).forEach(({ lift, wide, angle }) => {
        const shift = Vec.add([0, 0.2 + lift * 2, 0], side, Math.cos(angle) * 0.9);
        streaks.add(Vec.add(Vec.mix(start, goal, tail), shift), Vec.add(Vec.mix(start, goal, head), shift), 0.004, Vec.scale(trail.color, (1 - age) * wide), 1, trail.wide * wide * 0.6);
      });
    });
  }

  gleam(time, streaks, eye) {
    const { slow: { motes }, merge, soul } = this.script;
    const passed = this.tempo.since(time);
    const hush = this.hush(time);
    this.renderEcho(streaks, time, (moment, age) => [0, this.rise(moment) + 0.6 + age * 0.8, 0]);
    this.float(streaks, this.motes, passed, { ...this.script.motes, ...motes, at: HERE, share: hush });
    const heart = [0, this.rise(time) + 1.1, 0];
    this.threads.forEach(({ angle, speed, lift, wide, late }) => {
      const share = (passed - 0.15 - late * 0.95) / 0.42;
      if (share <= 0 || share >= 1) return;
      const spot = (part) => {
        const left = (1 - part) ** 1.3;
        const turn = angle + left * 1.9;
        const far = (1.5 + speed * 5) * left;
        return Vec.add(heart, [Math.cos(turn) * far, (lift * 4 - 1.6) * left, Math.sin(turn) * far]);
      };
      streaks.add(spot(Math.max(0, share - 0.16)), spot(share), 0.004, Vec.scale(merge.color, hush * Math.sin(share * Math.PI)), 1, 0.03 * wide);
    });
    const flash = (passed - soul.born) / 0.3;
    if (eye && flash > 0 && flash < 1) SolidPlay.star(streaks, eye, heart, 3.4 * (1 - flash), merge.color, 0.4, 8);
  }

  dust(time, dust) {
    const { kick, puffs, ruin } = this.script;
    this.dashes.forEach(({ start, goal, at, end }) => {
      this.blast(dust, this.kick, time, { at: start, from: at, ...kick });
      this.blast(dust, this.kick, time, { at: goal, from: end - 0.03, ...kick });
    });
    this.blast(dust, this.puffs, time, { at: this.heart, from: this.beats.land, ...puffs });
    this.surge(dust, time, ruin.surge);
  }
}
