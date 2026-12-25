import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';
import { BeastPlay } from './BeastPlay.js';

export class HuntPlay extends BeastPlay {
  plan() {
    const { herd, watchers, flecks, motes, puffs, ruin: { plough } } = this.script;
    this.herd = this.many(herd.count, (random, index) => ({
      side: herd.wide * (((index * 0.618) % 1) * 2 - 1) + random.range(-0.3, 0.3),
      from: herd.from[0] + (herd.from[1] - herd.from[0]) * (index / herd.count),
      speed: random.range(...herd.speed),
      scale: random.range(...herd.scale),
      phase: random.range(0, 6),
      bound: random.range(...herd.bound),
      seed: random.range(0, 40),
    }));
    this.watchers = watchers.list.map(([x, z, scale, opens], index) => ({ at: [x, 0, z], scale, opens, late: index }));
    this.flecks = this.planBits(flecks.count);
    this.motes = this.planBits(motes.count);
    this.puffs = this.planBits(puffs.count);
    this.kick = this.planBits(30);
    this.ploughed = this.planPlough(plough);
  }

  get far() {
    return Vec.dot(this.heart, this.aim);
  }

  subject(time) {
    const [ahead, high] = this.alphaSpot(time);
    return Vec.add(Vec.scale(this.aim, ahead), [0, high + this.script.alpha.scale * 0.9, 0]);
  }

  alphaSpot(time) {
    const { from, start, high } = this.script.alpha;
    const share = Track.ramp(time, from, this.beats.land);
    const past = Math.max(0, time - this.beats.land);
    return [start + (this.far - start) * share + past * 5 * Math.exp(-past * 6), high * Math.sin(Math.min(1, share) * Math.PI) ** 0.8];
  }

  beasts(time) {
    return { wolf: time < this.beats.strikes - 0.02 && !this.isRunning(time) ? this.watching(time) : this.running(time) };
  }

  isRunning(time) {
    return time > this.beats.ink + 0.1;
  }

  watching(time) {
    const { fade, near } = this.script.watchers;
    const shown = Track.smooth(time, ...fade);
    return this.watchers.map(({ at, scale, opens, late }) => {
      const open = Track.smooth(time, opens, opens + 0.1);
      const step = Track.ease('rest', Track.ramp(time, opens, 1.1)) * near;
      const toward = Vec.unit(Vec.sub([0.6, 0, 6], at));
      return {
        at: Vec.add(at, toward, step), yaw: this.facing(toward), scale, eyes: open * (0.85 + 0.15 * Math.sin(time * 6 + late)), light: 0, fade: shown,
        joints: { head: { pitch: -0.2 + open * 0.16, yaw: 0.1 * Math.sin(late * 2.4) }, jaw: { pitch: -0.12 * open - (scale > 2 ? 0.24 * open : 0) }, tail: { pitch: 0.3 }, frontLeft: { pitch: 0.14 * Math.sin(late) }, frontRight: { pitch: -0.12 * Math.sin(late) }, backLeft: { pitch: 0.1 }, backRight: { pitch: -0.1 } },
      };
    });
  }

  spot({ side, from, speed, bound, phase }, time) {
    const { start } = this.script.herd;
    const ahead = start + (time - from) * speed;
    const stride = ahead * 0.34 + phase;
    return { ahead, stride, at: Vec.add(Vec.add(Vec.scale(this.aim, ahead), this.right, side), [0, Math.max(0, Math.sin(stride + 1.3)) * bound, 0]) };
  }

  running(time) {
    const { herd, alpha } = this.script;
    const gone = 1 - Track.smooth(time, ...herd.fade);
    const wolves = this.herd.map((wolf) => {
      const { ahead, stride, at } = this.spot(wolf, time);
      if (ahead < herd.start || ahead > herd.end || gone <= 0.02) return null;
      const share = Math.min(1, (ahead - herd.start) / 5, (herd.end - ahead) / 6);
      return { at, yaw: this.aimYaw, pitch: 0.2 * Math.sin(stride + 0.4), scale: wolf.scale, fade: Math.min(gone, share), eyes: 1, light: 0.05, joints: BeastPlay.gallop(stride, 0.95) };
    }).filter(Boolean);
    const [ahead, high] = this.alphaSpot(time);
    if (time < alpha.from || gone <= 0.02) return wolves;
    const share = Track.ramp(time, alpha.from, this.beats.land);
    const down = Track.smooth(time, 2.88, 2.93);
    const press = 0.2 * Track.pulse(time, 2.895, 2.93, 3.08);
    const reach = Math.sin(share * Math.PI);
    return [...wolves, {
      at: Vec.add(Vec.scale(this.aim, ahead), [0, high, 0]), yaw: this.aimYaw, pitch: (0.42 - share * 0.95) * (1 - down), scale: alpha.scale * Track.smooth(time, alpha.from, alpha.from + 0.08), stretch: [1 + press * 0.5, 1 - press, 1], pivot: [0, 0, 0], fade: gone, eyes: 1.6, light: 0.08, line: 0.7,
      joints: {
        head: { pitch: -0.1 - share * 0.22 + down * 0.2 }, jaw: { pitch: -0.72 * Track.smooth(share, 0.2, 0.7) }, tail: { pitch: 0.35 + reach * 0.3 },
        frontLeft: { pitch: (0.6 + reach * 0.75) * (1 - down * 0.7) }, frontRight: { pitch: (0.35 + reach * 0.75) * (1 - down * 0.8) }, backLeft: { pitch: -reach * 1.15 + down * 0.4 }, backRight: { pitch: -reach * 0.9 + down * 0.5 },
      },
    }];
  }

  foe(enemy, index, time) {
    if (time < this.beats.land) return { lift: Math.abs(Math.sin(time * 34 + index * 2)) * 0.07 * Track.smooth(time, 2.1, 2.3), lean: 0 };
    return this.toss(enemy, index, time, this.script.ruin.toss);
  }

  lamps(time) {
    const { hero, alpha, color } = this.script.lamp;
    const [ahead, high] = this.alphaSpot(time);
    return [
      { at: Vec.add(this.heart, [0, 1.4, 0]), power: Track.at(alpha, time), color },
      { at: Vec.add(Vec.scale(this.aim, ahead + 4), [0, high + 4, 0]), power: time > 2.5 ? 16 : 0, color },
      { at: [0.9, 2.6, 0.9], power: Track.at(hero, time), color },
    ];
  }

  sky(time) {
    const { close, run } = this.script.open.moon;
    return { ...super.sky(time), uTilt: time < this.beats.strikes ? close : this.local(run, [0, 0, 0]) };
  }

  air(time) {
    const { wide, thick, front, back, bound } = this.script.smoke;
    return { uHeart: this.heart, uShaft: [wide, Track.at(thick, time), Track.at(front, time), back], uAim: this.aim, uBound: bound };
  }

  floor(time) {
    const { reach, glow, wide } = this.script.crack;
    return { ...super.floor(time), uCrack: [this.heart[0], this.heart[2], Track.at(reach, time), Track.at(glow, time)], uRift: [wide, 0, 0, 0] };
  }

  stones(time, rocks, eye) {
    const { fall, plough } = this.script.ruin;
    const { land } = this.beats;
    if (time < land) return;
    this.ploughed.forEach((stone) => this.hurl(rocks, [stone], { at: Vec.scale(this.aim, stone.ahead), from: land + Math.abs(stone.ahead - this.far) * plough.speed, ...fall }, time, eye));
    super.stones(time, rocks, eye);
  }

  inkStones(time, rocks) {
    if (time < this.beats.land) return;
    this.ploughed.forEach(({ way, far, ahead, size, up, out, axis, turn }) => {
      const age = time - this.beats.land;
      rocks.add(Vec.add(Vec.add(Vec.scale(this.aim, ahead), way, far + out * age), [0, up * age * 0.5, 0]), size, axis, turn);
    });
  }

  glows(time, streaks, eye, hero) {
    const { motes, flecks, trail } = this.script;
    this.float(streaks, this.motes, time, { ...motes, at: time < this.beats.strikes ? [0, 0, -1] : Vec.scale(this.heart, 0.6), share: Track.smooth(time, 0.3, 0.8) * (1 - Track.smooth(time, 3.05, 3.25)) });
    this.renderRings(time, streaks, eye, hero);
    this.spray(streaks, this.flecks, time, { ...flecks, at: Vec.add(this.heart, [0, 0.3, 0]), from: this.beats.land });
    if (time > this.beats.strikes && time < this.beats.land + 0.2) this.herd.forEach((wolf) => {
      const now = this.spot(wolf, time);
      if (now.ahead < this.script.herd.start + 3 || now.ahead > this.script.herd.end - 4) return;
      const fresh = 1 - this.hush(time) * 0.4;
      [0.55, 1.15].forEach((high, index) => streaks.add(Vec.add(Vec.add(now.at, this.aim, -trail.long * wolf.scale), [0, high * wolf.scale, 0]), Vec.add(now.at, [0, high * wolf.scale, 0]), 0.004, Vec.scale(trail.color, fresh * (index ? 1 : 0.5)), 1, trail.wide));
    });
    const age = (time - this.beats.land) / 0.18;
    if (age >= 0 && age < 1) SolidPlay.star(streaks, eye, Vec.add(this.heart, [0, 1, 0]), 8 * (1 - age), flecks.color, 0.3, 8);
  }

  gleam(time, streaks) {
    const { motes } = this.script.slow;
    const passed = this.tempo.since(time);
    this.renderEcho(streaks, time, (moment, age) => {
      const [ahead] = this.alphaSpot(moment);
      return Vec.add(Vec.scale(this.aim, ahead), [0, 0.3 + age * 0.8, 0]);
    });
    this.float(streaks, this.motes, passed, { ...this.script.motes, ...motes, at: Vec.add(Vec.scale(this.aim, this.far * 0.75), [0, 0, 0]), share: this.hush(time) });
  }

  dust(time, dust) {
    const { land } = this.beats;
    const { colors, herd, kick } = this.script;
    if (time > this.beats.strikes && time < 3.2) this.herd.forEach((wolf) => {
      [0.05, 0.11, 0.18].forEach((late, index) => {
        const then = this.spot(wolf, time - late);
        if (then.ahead < herd.start + 2 || then.ahead > herd.end) return;
        const age = late / 0.22;
        dust.add([then.at[0], 0.3 + index * 0.3, then.at[2]], kick.size * (0.5 + age * 1.3), colors.dust, kick.strength * (1 - age) * (1 - Track.smooth(time, 3.02, 3.2)), wolf.seed + index * 3, { turn: wolf.phase + index, stretch: 1.4, heat: 0 });
      });
    });
    this.blast(dust, this.puffs, time, { at: this.heart, from: land, ...this.script.puffs });
    this.blast(dust, this.kick, time, { at: [0, 0, 0], from: 2.52, life: 0.4, reach: 4, high: 1.4, size: 1, strength: 0.7, shell: 0.5 });
    this.surge(dust, time, this.script.ruin.surge);
  }
}
