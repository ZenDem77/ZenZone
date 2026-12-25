import { SOLID_ULTIMATE } from '../../../../data/ultimates/solid.js';
import { Comfort } from '../../../../systems/Comfort.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';

const GONE = -60;

export class MoonlessPlay extends SolidPlay {
  plan() {
    const { cuts, flecks, vanish, shards, wake } = this.script;
    this.marks = this.ground.foes.filter((foe) => this.hits(foe));
    this.crowd = this.findCrowd();
    this.cuts = cuts.times.map((at, index) => this.planCut(at, index));
    this.flecks = this.planBits(flecks.count);
    this.ashes = this.planBits(vanish.count);
    this.puffs = this.planBits(38);
    this.motes = this.planBits(70);
    this.shards = this.planBits(shards.count);
    const aim = Math.atan2(this.aim[2], this.aim[0]);
    this.ahead = this.planBits(wake.count).map((bit) => ({ ...bit, angle: aim + (bit.angle / Math.PI - 1) * wake.fan }));
  }

  findCrowd() {
    const { marks, ground } = this;
    if (!marks.length) return Vec.add(this.heart, this.aim, this.script.cuts.empty);
    return Vec.scale(marks.reduce((sum, foe) => Vec.add(sum, ground.place(foe)), [0, 0, 0]), 1 / marks.length);
  }

  local([side, high, ahead], base) {
    return Vec.add(Vec.add([base[0], base[1] + high, base[2]], this.right, side), this.aim, ahead);
  }

  planCut(at, index) {
    const { random, marks } = this;
    const { reach, lean, along, spread, high } = this.script.cuts;
    const mark = marks[index % Math.max(1, marks.length)];
    const free = this.local([random.range(-spread, spread), random.range(...high), random.range(-spread, spread)], this.crowd);
    const heart = mark && index < marks.length * 3 ? this.ground.place(mark, mark.radius / SOLID_ULTIMATE.unit) : free;
    const side = index % 2 ? 1 : -1;
    const flat = Vec.unit(Vec.add(Vec.scale(this.right, side), this.aim, random.range(-along, along)));
    const way = Vec.unit(Vec.add(flat, [0, 1, 0], random.range(...lean) * (index % 4 < 2 ? 1 : -1)));
    return { at, heart, way, flat, mark, index, reach: random.range(...reach), seed: random.range(0, 40) };
  }

  shotAt(time) {
    const { shots } = this.script;
    return shots.findLast(({ start }) => time >= start) ?? shots[0];
  }

  shot(time, shots) {
    return this.standAt(this.shotAt(time).from, super.shot(time, shots), time);
  }

  still(index, held = 0) {
    const still = super.still(index, held);
    const { from, time } = this.script.ink[index];
    return { ...still, shot: this.standAt(from, still.shot, time) };
  }

  standAt(from, shot, time) {
    if (from === 'crowd') return { ...shot, at: Vec.add(shot.at, this.crowd), look: Vec.add(shot.look, this.crowd) };
    if (from !== 'hip') return shot;
    const frame = Frame.turned({ at: [0, 0, 0], yaw: this.yaw(time), scale: SOLID_ULTIMATE.hero });
    return { ...shot, at: Frame.carry(frame, shot.at), look: Frame.carry(frame, shot.look) };
  }

  get stillYaw() {
    return this.aimYaw + Math.PI + this.script.still.back;
  }

  yaw(time) {
    if (time < this.beats.strikes) return super.yaw(time);
    return this.stillYaw - (Math.PI + this.script.still.back) * Track.smooth(time, 3.1, 3.3);
  }

  hero(time, top) {
    const pose = super.hero(time, top);
    const { hidden, hero } = this.script;
    if (this.inking || time < hidden[0]) return { ...pose, grip: { ...pose.grip, out: Track.at(hero.out, time), loose: 0, grab: Track.at(hero.grab, time) } };
    return time < hidden[1] ? this.flashing(pose, time) : this.sheathing(pose, time);
  }

  flashing(pose, time) {
    const { show, slide, place, squat, poses } = this.script.flash;
    const cut = this.cuts.findLast(({ at }) => time >= at);
    const age = cut ? (time - cut.at) / show : 1;
    if (age >= 1) return { ...pose, at: [0, GONE, 0] };
    const spot = Vec.add(MoonlessPlay.spot(cut, place), cut.flat, -slide * (1 - Track.ease('out', age)));
    return { ...pose, at: [spot[0], 0, spot[2]], yaw: Math.atan2(-cut.flat[0], -cut.flat[2]), rise: squat, grip: { ...pose.grip, ...poses[cut.index % poses.length], out: 0, loose: 1, grab: 1 } };
  }

  sheathing(pose, time) {
    const { out, home, worn, free } = this.script.still;
    const share = time >= this.tempo.snap ? 0 : Math.max(home, Track.at(out, this.tempo.since(time)));
    return { ...pose, grip: { ...pose.grip, out: share, loose: 0, grab: 1, worn, free } };
  }

  foe(enemy, index, time) {
    const { life, shift, seam, wait, mark, flash } = this.script.split;
    const cut = this.cuts.find((own) => own.mark === enemy) ?? this.cuts[index % this.cuts.length];
    const calm = { lift: 0, lean: 0 };
    if (!this.hits(enemy) || time < cut.at) return calm;
    const age = time - this.tempo.snap - wait;
    if (age <= 0) {
      const near = Track.smooth(this.tempo.since(time), 1.2, this.tempo.length);
      return { ...calm, slice: { way: cut.way, shift: 0, seam: mark.calm + mark.near * near + mark.hot * Math.exp(-(time - cut.at) * 26) } };
    }
    const thrown = this.toss(enemy, index, time, this.script.ruin.toss);
    if (age >= life) return { ...thrown, flash };
    const open = Track.ease('out', Math.min(1, age / 0.05)) * (1 - Track.ease('in', age / life));
    return { ...thrown, flash, slice: { way: cut.way, shift: shift * open, seam: seam * (1 - age / life) ** 2 } };
  }

  lamps(time) {
    const { color, cut, fade, hang, blade, high, near } = this.script.lamp;
    const now = this.cuts.findLast(({ at }) => time >= at);
    const age = now ? time - now.at : Infinity;
    const base = Track.at(hang, time);
    const flash = age < fade ? Comfort.flash(cut * (1 - age / fade) ** 2) : 0;
    const spot = flash > base ? Vec.add(now.heart, [0, 0.6, 0]) : this.local([0, high, -near], this.crowd);
    return [
      { at: spot, power: time < this.beats.ink ? 0 : Math.max(flash, base), color },
      { at: this.mouth ?? [0, 1, 0], power: Track.at(blade, time), color },
    ];
  }

  moon(time) {
    const { moon, turned, from } = this.shotAt(time);
    return turned || from === 'hip' ? this.local(moon, [0, 0, 0]) : moon;
  }

  light(time) {
    const light = super.light(time);
    const { high, face, gloom } = this.script.moon;
    const [x, , z] = Vec.unit(this.moon(time));
    const dark = Track.at(gloom, time);
    return { ...light, uKey: Vec.unit([x, high, z]), uHazeColor: Vec.scale(light.uHazeColor, dark), uFace: this.shotAt(time).turned || time >= this.beats.strikes ? Vec.unit(this.local(face, [0, 0, 0])) : light.uFace };
  }

  sky(time) {
    const { size, phase, ring, bright, gloom } = this.script.moon;
    return { ...super.sky(time), uOpen: [Track.at(this.script.open.stars, time), size], uBolt: [Track.at(phase, time), Track.at(ring, time), Track.at(bright, time), Track.at(gloom, time)], uTilt: this.moon(time) };
  }

  air(time) {
    const { thick, reach, power, bound } = this.script.mist;
    return { uHeart: this.heart, uShaft: [Track.at(thick, time), Track.at(reach, time), Track.at(power, time), 0], uAim: this.aim, uBound: bound };
  }

  gust(time) {
    return [this.heart[0], this.heart[2], this.at('gust', time), 0];
  }

  subject(time) {
    return time >= this.script.hidden[1] && time < this.tempo.snap ? [0, 1, 0] : Vec.add(this.crowd, [0, 1.4, 0]);
  }

  lens(time, eye) {
    const spot = [0, 1.2, 0];
    return { ...super.lens(time), ...this.aimed(eye, spot), ...this.ring(eye, spot, time, this.script.ring), uSlits: this.slits(time) };
  }

  slits(time) {
    const { life, grow, shift, lines } = this.script.slits;
    const all = new Float32Array(12);
    const age = time - this.tempo.snap;
    if (age <= 0 || age >= life) return { each: 4, all };
    const open = Track.ease('out', Math.min(1, age / grow)) * (1 - Track.ease('soft', age / life)) * Comfort.shake;
    lines.forEach(({ turn, at }, index) => all.set([-Math.sin(turn), Math.cos(turn), at, shift * open * (index % 2 ? -1 : 1)], index * 4));
    return { each: 4, all };
  }

  stones(time, rocks, eye) {
    this.chunks.forEach((list) => this.hurl(rocks, list, { at: this.heart, from: this.tempo.snap, ...this.script.ruin.fall }, time, eye));
    this.pass(rocks, eye, time);
  }

  static spot({ heart, way, reach }, share) {
    return Vec.add(heart, way, share * reach);
  }

  slashes(time, hero, eye) {
    const { burst, late } = this.script.cuts;
    const age = time - this.tempo.snap;
    if (age <= 0) return [];
    const opened = this.cuts.flatMap(({ heart, way, reach, index, seed }) => {
      const own = (age - index * late) / burst.life;
      if (own <= 0 || own >= 1) return [];
      const side = Vec.unit(Vec.cross(way, eye.forward));
      const room = Track.ramp(Vec.dot(Vec.sub(heart, eye.at), eye.forward), ...burst.room);
      const wide = burst.wide * room * Track.ease('out', Math.min(1, (own * burst.life) / burst.grow)) * (1 - own * 0.6);
      return [{ heart: Vec.add(heart, side, -burst.bend * 0.5), across: Vec.scale(way, reach), along: Vec.scale(side, burst.bend), from: Math.PI, to: 0, wide, age: own * 0.9, seed, power: burst.power * (1 - own * 0.6), cover: 0.45, lean: 1 }];
    });
    return [...opened, ...this.crescent(age)];
  }

  sweepFrame(grown = 0) {
    const { ahead, high, reach: [wide, deep] } = this.script.sweep;
    const size = 1 + grown;
    return { heart: this.local([0, high, ahead - deep * 0.45], this.heart), across: Vec.scale(this.right, wide * size), along: Vec.scale(this.aim, deep * size) };
  }

  crescent(age) {
    const { span, open } = this.script.sweep;
    const own = age / open.life;
    if (own >= 1) return [];
    const wide = open.wide * Track.ease('out', Math.min(1, age / 0.05)) * (1 - own * 0.5);
    return [{ ...this.sweepFrame(open.grow * Track.ease('out', own)), from: span[0], to: span[1], wide, age: own * 0.85, seed: 5, power: open.power * (1 - own * 0.6), cover: 0.5, lean: 1 }];
  }

  glows(time, streaks, eye, hero) {
    const { flecks, vanish, glint } = this.script;
    this.mouth = Frame.carry(hero.model, hero.weapon.worn.at);
    if (time < this.tempo.snap + 0.03) {
      this.cuts.forEach((cut) => this.renderLine(streaks, eye, cut, time));
      this.renderSweep(streaks, time);
    }
    this.renderShards(streaks, time);
    this.flare(streaks, eye, (time - glint.from) / glint.life, glint);
    if (time >= vanish.from) this.spray(streaks, this.ashes, time, { ...vanish, at: [0, 0.9, 0], speed: [2, 9], pull: -2 });
    if (time < this.tempo.snap) return;
    this.spray(streaks, this.flecks, time, { ...flecks, at: Vec.add(this.heart, this.aim, 3), from: this.tempo.snap });
    const { click } = this.script.slow;
    this.flare(streaks, eye, (time - this.tempo.snap) / click.life, click);
  }

  flare(streaks, eye, age, { size, color }) {
    if (this.inking || age <= 0 || age >= 1) return;
    SolidPlay.star(streaks, eye, this.mouth, size * Math.min(1, age * 8) * (1 - age) ** 1.5, color, 0.3 + age * 0.4);
  }

  renderShards(streaks, time) {
    const { reach: [near, far], high: [low, top], long, wide: [thin, thick], flow: [drift, fall], turn: rate, out: [slow, fast], color, from, gone } = this.script.shards;
    const loose = this.loose(time);
    if (this.inking || time < from || loose >= gone) return;
    const blown = (1 - Math.exp(-6 * loose)) / 6;
    const passed = time - from + this.tempo.since(time) * 0.03 * this.hush(time);
    const tall = top - low;
    this.shards.forEach(({ angle, speed, lift, wide, turn, axis }) => {
      const out = near + (far - near) * Math.sqrt(speed) + (slow + (fast - slow) * lift) * blown;
      const up = low + (((lift * tall + fall * passed * (0.6 + speed)) % tall) + tall) % tall + blown * 9 * speed;
      const spot = Vec.add(this.local([Math.cos(angle) * out + drift * passed * (0.5 + speed), up, Math.sin(angle) * out], this.crowd), [0, Math.sin(passed * 5 + turn) * 0.08, 0]);
      const spin = turn + passed * rate * (1 + wide);
      const way = Vec.unit([Math.cos(spin), axis[1] * 0.8, Math.sin(spin) * Math.cos(turn)]);
      const shine = (0.35 + 0.65 * Math.abs(Math.sin(spin * 1.7))) * Math.min(1, passed * 12) * (1 - loose / gone);
      const size = long * wide * (1 + loose * 9);
      streaks.add(Vec.add(spot, way, -size), Vec.add(spot, way, size), thin * 0.4, Vec.scale(color, shine), 0.35, thin + (thick - thin) * wide * 0.7);
    });
  }

  renderLine(streaks, eye, cut, time) {
    const { flight, flash, flare, line, gleam } = this.script.cuts;
    const age = time - cut.at;
    if (age <= 0) return;
    const head = -1 + 2 * Track.ease('out', Math.min(1, age / flight));
    const tail = MoonlessPlay.spot(cut, -1);
    const front = MoonlessPlay.spot(cut, head);
    const fresh = Math.max(0, 1 - age / flash) ** 2;
    if (fresh > 0) streaks.add(tail, front, flare.wide * 0.12, Vec.scale(flare.color, Comfort.flash(fresh)), 0.35, flare.wide * fresh);
    const passed = this.tempo.since(time);
    const shimmer = 1 - line.shimmer * (0.5 + 0.5 * Math.sin(passed * 6 + cut.seed));
    const near = Track.smooth(passed, 1.4, this.tempo.length);
    const thick = line.wide * (1 + near * 0.8) * Math.min(1, age / flight);
    const middle = MoonlessPlay.spot(cut, Math.min(head, 0));
    const color = Vec.scale(line.color, shimmer * (1 + near * 1.6));
    streaks.add(tail, middle, thick * 0.15, color, 0.3, thick);
    if (head > 0) streaks.add(middle, front, thick, color, 0.3, thick * 0.15);
    if (this.hush(time) <= 0.1) return;
    const run = ((passed + cut.seed * 0.1) % gleam.every) / gleam.every * 2.4 - 1.2;
    const glide = (share) => MoonlessPlay.spot(cut, Math.max(-1, Math.min(1, share)));
    streaks.add(glide(run - gleam.long), glide(run + gleam.long), gleam.wide * 0.2, Vec.scale(gleam.color, Math.max(0, 1 - run * run)), 0.7, gleam.wide);
  }

  renderSweep(streaks, time) {
    const { at, flight, span: [from, to], steps, wide, power } = this.script.sweep;
    const age = time - at;
    if (age <= 0) return;
    const { heart, across, along } = this.sweepFrame();
    const head = Track.ease('out', Math.min(1, age / flight));
    const fresh = Math.max(0, 1 - age / 0.14) ** 2;
    const near = Track.smooth(this.tempo.since(time), 1.4, this.tempo.length);
    const { line, flare } = this.script.cuts;
    const spot = (share) => {
      const angle = from + (to - from) * share;
      return Vec.add(Vec.add(heart, across, Math.cos(angle)), along, Math.sin(angle));
    };
    for (let step = 0; step < steps; step++) {
      const [a, b] = [(step / steps) * head, ((step + 1) / steps) * head];
      const taper = Math.sin(((a + b) / 2) * Math.PI) ** 0.6;
      streaks.add(spot(a), spot(b), wide * taper * power + flare.wide * fresh * taper, Vec.add(Vec.scale(line.color, power * (1 + near)), flare.color, Comfort.flash(fresh)), 0.35);
    }
  }

  gleam(time, streaks, eye, hero) {
    const { slide, motes } = this.script.slow;
    const hush = this.hush(time);
    const passed = this.tempo.since(time);
    this.float(streaks, this.motes, passed, { ...motes, at: [0, 0, 0], share: hush });
    if (time < this.script.hidden[1]) return;
    const { shell, weapon } = hero;
    this.renderTemper(streaks, hero, passed, hush * Track.at(this.script.still.out, passed));
    const run = (passed * 0.85) % 1;
    const point = (share) => Frame.carry(shell, [weapon.bend(share) + 0.09, share * weapon.length, 0]);
    const lit = hush * Math.sin(run * Math.PI);
    streaks.add(point(Math.max(0, run * 0.55 - 0.05)), point(run * 0.55 + 0.05), slide.wide * 0.3, Vec.scale(slide.color, lit), 0.6, slide.wide);
    if (passed > 0.1 && passed < 1.86) SolidPlay.star(streaks, eye, this.mouth, 0.26 * hush * (0.8 + 0.2 * Math.sin(passed * 23)), slide.color, passed);
  }

  renderTemper(streaks, { shell, weapon }, passed, out) {
    const { steps, waves, high, at, off, wide, color, shine } = this.script.slow.temper;
    if (out <= 0.03) return;
    [1, -1].forEach((side) => {
      const point = (step) => {
        const share = 0.02 + (out - 0.02) * (step / steps);
        const wave = Math.sin(share * waves * 9) * 0.6 + Math.sin(share * waves * 23 + 1.3) * 0.4;
        return Frame.carry(shell, [weapon.bend(share) + at + wave * high, share * weapon.length, side * off]);
      };
      for (let step = 0; step < steps; step++) {
        const lit = 1 + shine * Math.max(0, 1 - Math.abs(step / steps - ((passed * 0.7) % 1.4)) * 5);
        streaks.add(point(step), point(step + 1), wide, Vec.scale(color, lit), 0.4);
      }
    });
  }

  dust(time, dust) {
    this.blast(dust, this.puffs, time, { ...this.script.burst, at: Vec.add(this.heart, this.aim, this.script.burst.ahead) });
    this.blast(dust, this.ahead, time, { at: this.heart, ...this.script.wake });
    if (time < this.beats.strikes || time > this.beats.land) return;
    this.cuts.forEach(({ at, heart, way, reach }) => {
      const age = (time - at) / 0.4;
      if (age <= 0 || age >= 1) return;
      this.motes.slice(0, 9).forEach(({ speed, lift, wide, turn, seed }) => {
        const spot = Vec.add(heart, way, (speed * 2 - 1) * reach * 0.7);
        dust.add([spot[0], 0.25 + lift * 0.7 * age, spot[2]], wide * (0.4 + age), this.script.colors.dust, 0.35 * (1 - age) * Math.min(1, age * 12), seed, { turn: turn + age, stretch: 1.4 });
      });
    });
  }
}
