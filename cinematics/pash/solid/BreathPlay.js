import { PASH_SOLID } from '../../../data/pash/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Comfort } from '../../../systems/Comfort.js';
import { Jolt } from '../../worldEnd/Jolt.js';
import { Track } from '../../worldEnd/Track.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const { view: VIEW, poses: POSES, ring: RING, crown: CROWN, drops: DROPS, shards: SHARDS, motes: MOTES, cloth: CLOTH, colors: COLORS } = PASH_SOLID;
const TAU = Math.PI * 2;
const ZERO = [0, 0, 0];

export class BreathPlay {
  constructor(script, scene, ground) {
    Object.assign(this, { script, scene, ground, beats: scene.beats, order: Object.keys(scene.beats), kept: new Map() });
    this.aim = this.aimOf();
    this.aimYaw = BreathPlay.yawOf(this.aim);
    this.turn = this.aim[0] >= 0 ? 1 : -1;
    this.right = Vec.scale([-this.aim[2], 0, this.aim[0]], this.turn);
    this.spot = ground.place(this.strikeSpot());
    this.random = new SeededRandom(DROPS.seed);
    this.drops = this.many(DROPS.seed, DROPS.each, (random) => ({ angle: random.range(0, TAU), up: random.range(...DROPS.up), out: random.range(...DROPS.out), size: random.range(...DROPS.size) }));
    this.motes = this.many(MOTES.seed, MOTES.count, (random) => ({ at: [random.range(-1, 1) * MOTES.reach, random.range(0.1, MOTES.high), random.range(-1, 1) * MOTES.reach], phase: random.range(0, TAU), size: random.range(...MOTES.size) }));
    this.glass = (script.glass ?? []).map(({ count, up, out, from, beat }, index) => ({ beat, pieces: this.many(SHARDS.seed + index, count, (random) => {
      const angle = random.range(0, TAU);
      const far = Math.sqrt(random.next());
      return { way: [Math.cos(angle), 0, Math.sin(angle)], start: far * from, out: random.range(...out) * (0.4 + far * 0.6), up: random.range(...up) * (1.25 - far * 0.65), size: random.range(...SHARDS.size) * (1 - far * 0.2), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], angle: random.range(0, TAU), spin: random.range(-SHARDS.spin, SHARDS.spin) };
    }) }));
    this.span = 1;
  }

  static yawOf(way) {
    return Math.atan2(-way[0], -way[2]);
  }

  aimOf() {
    const { way } = this.scene;
    return [Math.cos(way), 0, Math.sin(way)];
  }

  strikeSpot() {
    return this.scene.along(this.scene.reach);
  }

  many(seed, count, build) {
    const random = new SeededRandom(seed);
    return Array.from({ length: count }, (_, index) => build(random, index));
  }

  when(beat, share = 0) {
    const from = this.beats[beat];
    const next = this.beats[this.order[this.order.indexOf(beat) + 1]] ?? from;
    return from + (next - from) * share;
  }

  keyed(list) {
    if (!this.kept.has(list)) this.kept.set(list, list.map(([beat, share, value, ease]) => [this.when(beat, share), value, ease]));
    return this.kept.get(list);
  }

  at(list, time) {
    return Track.at(this.keyed(list), time);
  }

  place(body, high = 0) {
    return this.ground.place(body, high);
  }

  local([side, high, ahead], base = ZERO) {
    return Vec.add(Vec.add([base[0], base[1] + high, base[2]], this.right, side), this.aim, ahead);
  }

  way([side, high, ahead]) {
    return Vec.unit(this.local([side, high, ahead]));
  }

  shotAt(time) {
    const { shots } = this.script;
    const index = Math.max(0, shots.findLastIndex(({ from }) => time >= this.beats[from] - 1e-6));
    const start = this.beats[shots[index].from];
    const end = shots[index + 1] ? this.beats[shots[index + 1].from] : this.beats.end;
    return { ...shots[index], start, share: Track.ramp(time, start, end) };
  }

  shot(time) {
    const { at, look, fov, roll = [[0, 0]], base, share, spans } = this.shotAt(time);
    const from = this.baseOf(base);
    const wide = spans ? this.span : 1;
    const put = (keys) => {
      const [side, high, ahead] = Track.at(keys, share);
      return this.local([side * wide, high, ahead * wide], from);
    };
    return { at: put(at), look: put(look), fov: Track.at(fov, share), roll: Track.at(roll, share) * this.turn };
  }

  baseOf(name) {
    if (name === 'boss') return ZERO;
    if (name === 'spot') return this.spot;
    const { player, body } = this.scene;
    return this.place(player, (body.lift / 26.6667) * 0.6);
  }

  fades(name, time) {
    const { end } = this.beats;
    const [from, to] = VIEW[name];
    return Track.smooth(time, end - from, end - to);
  }

  top(time) {
    return Math.max(1 - Track.smooth(time, ...(this.scene.short ? VIEW.shortDive : VIEW.dive)), this.fades('leave', time));
  }

  plain(time) {
    return Math.max(1 - Track.smooth(time, ...VIEW.plainIn), this.fades('plainOut', time));
  }

  opacity(time) {
    return Track.smooth(time, ...VIEW.fadeIn) * (1 - this.fades('fadeOut', time));
  }

  isLate(time) {
    return time > (this.beats.skip ?? this.beats.burst);
  }

  jolt(time) {
    const amount = this.at(this.script.shake, time);
    return [1, 4, 9].map((seed) => Jolt.at(time, PASH_SOLID.shake.rate, seed, amount));
  }

  static mixed(a, b, share) {
    const vec = (one, two) => one.map((value, axis) => value + (two[axis] - value) * share);
    const { head: from = {} } = a;
    const { head: to = {} } = b;
    const blend = (one = 0, two = 0) => one + (two - one) * share;
    return {
      hands: a.hands.map((hand, index) => {
        const other = b.hands[index];
        return { at: vec(hand.at, other.at), aim: vec(hand.aim, other.aim), up: vec(hand.up ?? [0, 1, 0], other.up ?? [0, 1, 0]), kind: share < 0.45 ? hand.kind : other.kind };
      }),
      head: { pitch: blend(from.pitch, to.pitch), yaw: blend(from.yaw, to.yaw), roll: blend(from.roll, to.roll) },
      lean: blend(a.lean, b.lean),
      breath: blend(a.breath, b.breath),
    };
  }

  posed(list, time) {
    const keys = this.keyed(list);
    const next = keys.findIndex(([start]) => start > time);
    if (next === 0) return BreathPlay.mixed(POSES[keys[0][1]], POSES[keys[0][1]], 0);
    if (next < 0) return BreathPlay.mixed(POSES[keys.at(-1)[1]], POSES[keys.at(-1)[1]], 0);
    const [from, a, ease] = keys[next - 1];
    const [to, b] = keys[next];
    return BreathPlay.mixed(POSES[a], POSES[b], Track.ease(ease, (time - from) / (to - from)));
  }

  faceAt(time) {
    return this.script.faces.findLast(([beat, share]) => time >= this.when(beat, share) - 1e-6)?.[2] ?? this.script.faces[0][2];
  }

  cloth(time) {
    const { rate, still } = CLOTH;
    const { hem } = this.script.wind;
    const strong = this.at(hem, time);
    return { sway: [Math.sin(time * rate * 2.3) * still[1] + Math.sin(time * 19) * strong * 0.12, still[0] + strong], flutter: Math.sin(time * 23) * strong * 0.16 };
  }

  pash(time, top) {
    const pose = this.posed(this.script.pash, time);
    const flat = Track.smooth(top, 0.5, 1);
    const turn = Math.atan2(Math.sin(Math.PI - this.aimYaw), Math.cos(Math.PI - this.aimYaw));
    const { robed } = this.scene.boss;
    const breath = pose.breath + Math.sin(time * 2.1) * 0.008;
    return {
      ...pose, ...this.cloth(time), breath, at: Vec.scale(this.aim, this.at(this.script.step, time) * (1 - top)), yaw: this.aimYaw + turn * flat, lean: pose.lean * (1 - top),
      rise: Math.max(0.05, 1 - flat * 0.95), head: { ...pose.head, pitch: pose.head.pitch * (1 - flat) + flat * Math.PI * 0.46 }, robed, expression: this.faceAt(time),
    };
  }

  echo() {
    return null;
  }

  hero(time, top) {
    const { player, body } = this.scene;
    const rise = Math.max(0.05, 1 - top);
    const flat = Track.smooth(top, 0.5, 1);
    const facing = BreathPlay.yawOf(Vec.scale(this.aim, -1));
    const seen = Math.atan2(-Math.cos(player.aimAngle), -Math.sin(player.aimAngle));
    const turn = Math.atan2(Math.sin(seen - facing), Math.cos(seen - facing));
    const { lean, wind } = this.script.hero;
    return { at: this.place(player, this.heroHigh(time) * (1 - top)), yaw: facing + turn * flat, pitch: (this.at(lean, time) + this.tumble(time)) * rise, roll: 0, rise, wind: this.at(wind, time), time, armed: true };
  }

  heroHigh() {
    return this.scene.body.lift / 26.6667;
  }

  tumble() {
    return 0;
  }

  winds() {
    return [];
  }

  rings() {
    const { rings, time } = this.scene;
    return rings.map(({ x, y, at, size }) => {
      const age = (time - at) / RING.life;
      const [px, , pz] = this.place({ x, y });
      return [px, pz, 0.25 + (time - at) * RING.speed * (0.55 + size * 0.3), RING.power * Math.min(1.5, 0.45 + size * 0.5) * Math.max(0, 1 - age) ** 1.4];
    }).filter(([, , , power]) => power > 0.01);
  }

  crowns() {
    const { time } = this.scene;
    return this.splashes().map(({ x, y, at, size }, index) => ({ at: this.place({ x, y }), reach: CROWN.reach * (0.4 + size), tall: CROWN.tall * size, age: (time - at) / (CROWN.life * (0.75 + size * 0.2)), seed: index * 3.7 })).filter(({ age }) => age > 0 && age < 1);
  }

  splashes() {
    return this.scene.rings.filter(({ size }) => size >= CROWN.least);
  }

  spray(streaks) {
    const { time } = this.scene;
    this.splashes().forEach(({ x, y, at, size }, index) => {
      const age = time - at;
      if (age <= 0 || age > DROPS.life) return;
      const base = this.place({ x, y });
      const strong = Math.min(2, 0.5 + size * 0.55);
      const spotAt = ({ angle, out, up }, when) => [base[0] + Math.cos(angle + index) * (size * 0.5 + out * strong * when), up * strong * when - (DROPS.pull * when * when) / 2, base[2] + Math.sin(angle + index) * (size * 0.5 + out * strong * when)];
      this.drops.forEach((drop) => {
        const now = spotAt(drop, age);
        if (now[1] < 0) return;
        streaks.add(spotAt(drop, Math.max(0, age - 0.03)), now, drop.size * 0.4, Vec.scale(COLORS.hot, 1.1), 0.6, drop.size);
      });
    });
  }

  float(time, streaks) {
    this.motes.forEach(({ at, phase, size }) => {
      const spot = Vec.add(Vec.add(this.spot, at), [Math.sin(time * 0.7 + phase) * 0.4, Math.sin(time * 0.9 + phase * 2) * 0.25, Math.cos(time * 0.6 + phase) * 0.4]);
      streaks.add(spot, Vec.add(spot, [0, size, 0]), size, Vec.scale(COLORS.glow, 1.3 + Math.sin(time * 2 + phase) * 0.7), 1);
    });
  }

  glows(time, streaks) {
    this.spray(streaks);
    this.float(time, streaks);
  }

  shards(time, add) {
    this.glass.forEach(({ beat, pieces }) => {
      const age = time - this.beats[beat];
      if (age <= 0 || age > 1.6) return;
      pieces.forEach(({ way, start, out, up, size, axis, angle, spin }) => {
        const spot = Vec.add(Vec.add(this.spot, way, start + out * age), [0, up * age - (SHARDS.pull * age * age) / 2, 0]);
        if (spot[1] > -size) add(spot, size * Math.min(1, age * 18), axis, angle + spin * age);
      });
    });
  }

  lamps() {
    return [];
  }

  broken() {
    return { size: 0, hole: 0, light: 0 };
  }

  moonWay() {
    return this.way(this.script.moon.toward);
  }

  light(time, eye, below) {
    const { key, ambient, bounce, rim, face, haze } = PASH_SOLID[below ? 'underLight' : 'light'];
    return {
      uKey: below ? Vec.unit([0.12, 1, 0.1]) : this.way(this.script.key), uKeyColor: key, uAmbient: ambient, uBounce: bounce, uRimColor: rim, uFaceColor: face,
      uFace: Vec.unit(Vec.add(Vec.add(Vec.scale(eye.forward, -1), eye.up, 0.35), eye.right, 0.3)), uHazeColor: haze.color, uHaze: haze.rate,
    };
  }

  air(time) {
    const { front, mist } = this.script;
    return { uHeart: this.spot, uAim: [0, 1, 0], uShaft: [this.at(mist, time), this.at(front.reach, time), 0, 0], uBolt: [0, 0, this.at(front.power, time), 0], uBound: [34, 5.5] };
  }

  lens(time) {
    const { exposure, rush, split, hush } = this.script.lens;
    return { uExposure: 1.1 * (1 + Comfort.flash(this.at(exposure, time) - 1)), uRush: this.at(rush, time), uSplit: this.at(split, time), uHush: this.at(hush, time), uHushTint: [0.92, 0.96, 1.12] };
  }

  rush(time) {
    return this.at(this.script.lens.blur, time);
  }

  focus(time) {
    const { focus } = this.script.lens;
    if (!focus || time < this.beats[focus.from] || time >= this.beats[focus.to]) return null;
    const { at, look } = this.shot(time);
    return [Math.max(0.8, Vec.length(Vec.sub(look, at)) * 0.95), focus.strength, focus.most];
  }
}
