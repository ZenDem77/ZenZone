import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Comfort } from '../../../systems/Comfort.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Track } from '../../worldEnd/Track.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';

const TAU = Math.PI * 2;

export class SolidPlay {
  constructor(script, ultimate, ground) {
    this.script = script;
    this.ultimate = ultimate;
    this.settings = ultimate.settings;
    this.ground = ground;
    this.heart = ground.place(ultimate.center);
    this.aim = [Math.cos(ultimate.angle), 0, Math.sin(ultimate.angle)];
    this.aimYaw = Math.atan2(-this.aim[0], -this.aim[2]);
    this.beats = SolidPlay.beats();
    this.random = new SeededRandom(this.settings.art.seed + 31);
    this.plan();
  }

  static beats() {
    const { timing, impact } = CONFIG.ultimate;
    const ink = timing.freeze + timing.closeUp;
    const strikes = ink + impact.frames.reduce((sum, { hold }) => sum + hold, 0);
    return { closeUp: timing.freeze, ink, strikes, land: strikes + timing.slashes, end: strikes + timing.slashes + timing.release };
  }

  plan() {}

  at(name, time) {
    return Track.at(this.script[name], time);
  }

  many(count, build) {
    return Array.from({ length: count }, (_, index) => build(this.random, index));
  }

  share(time) {
    return Track.ramp(time, this.beats.strikes, this.beats.land);
  }

  after(time) {
    return time - this.beats.land;
  }

  get right() {
    return [-this.aim[2], 0, this.aim[0]];
  }

  local([side, high, ahead], base) {
    const { right, aim } = this;
    const turn = right[2] >= 0 ? 1 : -1;
    return Vec.add(Vec.add([base[0], base[1] + high, base[2]], right, side * turn), aim, ahead);
  }

  shot(time, shots = this.script.shots) {
    const { at, look, fov, roll = [[0, 0]], from = 'hero', turned = false } = shots.findLast((shot) => time >= shot.start) ?? shots[0];
    const base = from === 'heart' ? this.heart : [0, 0, 0];
    const place = (keys) => (turned ? this.local(Track.at(keys, time), base) : Vec.add(base, Track.at(keys, time)));
    return { at: place(at), look: place(look), fov: Track.at(fov, time), roll: Track.at(roll, time) };
  }

  still(index, held = 0) {
    const { exposure, drift, frames } = SOLID_ULTIMATE.ink;
    const { side, cut = SOLID_ULTIMATE.ink.cut } = frames[index];
    const { time, at, look, fov, roll, from = 'hero', turned = false, ...own } = this.script.ink[index];
    const base = from === 'heart' ? this.heart : [0, 0, 0];
    const place = (spot) => (turned ? this.local(spot, base) : Vec.add(base, spot));
    return { exposure, cut, side, ...own, time: time + held * drift, shot: { at: place(at), look: place(look), fov, roll } };
  }

  hits(enemy) {
    return this.ultimate.targets.includes(enemy);
  }

  progress(time) {
    return (time - this.beats.strikes) / (this.beats.land - this.beats.strikes);
  }

  timeOf(share) {
    return this.beats.strikes + share * (this.beats.land - this.beats.strikes);
  }

  yaw(time) {
    const { yaw, turn } = this.script.hero;
    const close = Track.at(yaw, time);
    const gap = Math.atan2(Math.sin(close - this.aimYaw), Math.cos(close - this.aimYaw));
    return this.aimYaw + gap * (time < this.beats.ink ? Track.smooth(time, ...turn) : 0);
  }

  hero(time, top) {
    const { high, lean, roll, wind, hand, along, facing, free, squat } = this.script.hero;
    const at = (keys) => Track.at(keys, time);
    const rise = Math.max(0.05, 1 - top);
    const grip = { hand: at(hand), along: at(along), facing: at(facing), free: at(free), share: Track.smooth(rise, 0.35, 0.85), drawn: this.isDrawn(time) };
    return { at: [0, at(high), 0], yaw: this.yaw(time), pitch: at(lean) * rise, roll: at(roll) * rise, rise: rise * at(squat), wind: at(wind), time, grip };
  }

  posed(time, { lean, yaw, ...grip } = {}) {
    const hero = this.hero(time, 0);
    return { ...hero, pitch: lean ?? hero.pitch, yaw: yaw ?? hero.yaw, grip: { ...hero.grip, ...grip } };
  }

  isDrawn() {
    return false;
  }

  foe() {
    return { lift: 0, lean: 0 };
  }

  lamps() {
    return [];
  }

  light(time) {
    const { key, ambient, bounce, rim, haze } = this.script.light;
    return {
      uKey: Vec.unit(Track.at(key.toward, time)), uKeyColor: Track.at(key.color, time), uAmbient: Track.at(ambient, time), uBounce: Track.at(bounce, time),
      uRimColor: rim, uHazeColor: haze.color, uHaze: haze.rate, uFace: Vec.unit(SOLID_ULTIMATE.face), uFaceColor: Track.at(this.script.light.face, time),
    };
  }

  lens(time) {
    const { exposure, rush, split = [[0, 0.012]] } = this.script.lens;
    const bright = Track.at(exposure, time);
    return { uExposure: 1 + Comfort.flash(bright - 1), uRush: Track.at(rush, time), uSplit: Track.at(split, time) };
  }

  shake(time) {
    return this.at('shake', time);
  }

  sky() {
    return { uOpen: [1, 0], uBolt: [0, 0, 0, 0], uTilt: [0, 1, 0] };
  }

  floor(time) {
    return { uCrack: [0, 0, 0, 0], uRift: [0.3, 0, 0, 0], uWave: this.wave(time), uGust: this.gust(time), uWet: this.script.wet ?? 0 };
  }

  gust(time) {
    const { heart } = this;
    return [heart[0], heart[2], this.at('gust', time), 0];
  }

  wave(time) {
    const { from, life, reach, power } = this.script.wave;
    const age = Track.ramp(time, from, from + life);
    const { heart } = this;
    return [heart[0], heart[2], reach * Track.ease('out', age), age > 0 ? power * (1 - age) ** 1.4 : 0];
  }

  air() {
    return null;
  }

  focus(time) {
    const { focus } = this.script.lens;
    return time < this.beats.strikes ? Track.at(focus, time) : null;
  }

  charge() {
    return 0;
  }

  heat() {
    return 0;
  }

  relics() {
    return [];
  }

  stones() {}

  slashes() {
    return [];
  }

  glows() {}

  dust() {}

  ring(eye, spot, time, { from, grow, life, wide, push }) {
    const age = (time - from) / life;
    if (age <= 0 || age >= 1) return {};
    const seen = eye.project(spot);
    if (seen.depth <= 0) return {};
    const center = [seen.x / CONFIG.canvas.width, 1 - seen.y / CONFIG.canvas.height];
    return { uCenter: center, uRing: [grow * Track.ease('out', age), wide * (0.5 + age), -push * (1 - age) ** 1.5, 1] };
  }

  aimed(eye, spot) {
    const seen = eye.project(spot);
    return seen.depth > 0 ? { uCenter: [seen.x / CONFIG.canvas.width, 1 - seen.y / CONFIG.canvas.height] } : {};
  }

  planBits(count) {
    return this.many(count, (random) => ({ angle: random.range(0, TAU), speed: random.next(), lift: random.next(), wide: random.range(0.6, 1.4), turn: random.range(0, TAU), seed: random.range(0, 40), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], late: random.next() }));
  }

  blast(dust, bits, time, { at, from, life, reach, high, size, strength, color = this.script.colors.dust }) {
    const age = (time - from) / life;
    if (age <= 0 || age >= 1) return;
    const out = Track.ease('out', age);
    bits.forEach(({ angle, speed, lift, wide, turn, seed }) => {
      const far = reach * (0.2 + 0.8 * speed) * out;
      const up = high * lift * lift * out;
      dust.add([at[0] + Math.cos(angle) * far, at[1] + up + size * 0.3, at[2] + Math.sin(angle) * far], size * wide * (0.4 + out), color, strength * Math.min(1, age * 14) * (1 - age) ** 1.4, seed, { turn: turn + age, stretch: 1.2 });
    });
  }

  spray(streaks, bits, time, { at, from, speed: [slow, fast], life, size, color, aim = null, pull = 16 }) {
    const age = time - from;
    if (age <= 0 || age >= life) return;
    bits.forEach(({ angle, speed, lift, wide, late }) => {
      const own = life * (0.45 + 0.55 * late);
      if (age >= own) return;
      const rate = slow + (fast - slow) * speed;
      const steep = 0.15 + lift * 1.15;
      const round = [Math.cos(angle) * Math.cos(steep), Math.sin(steep), Math.sin(angle) * Math.cos(steep)];
      const way = aim ? Vec.unit(Vec.add(aim, round, 0.45)) : round;
      const spot = (t) => {
        const far = (rate * (1 - Math.exp(-3.2 * t))) / 3.2;
        const point = Vec.add(at, way, far);
        return [point[0], Math.max(0.02, point[1] - pull * 0.5 * t * t), point[2]];
      };
      const dim = (1 - age / own) ** 1.3;
      streaks.add(spot(Math.max(0, age - 0.035)), spot(age), size * wide * 0.3, Vec.scale(color, dim), 0.8, size * wide);
    });
  }

  float(streaks, bits, time, { at, reach, high, size, color, rise = 0.5, share = 1 }) {
    if (share <= 0) return;
    bits.forEach(({ angle, speed, lift, turn, wide }) => {
      const flow = (lift + (time * rise * (0.4 + speed)) / high * 2) % 1;
      const far = reach * Math.sqrt(speed);
      const sway = 0.35 * Math.sin(time * 1.7 + turn);
      const spot = [at[0] + Math.cos(angle) * far + sway, at[1] + flow * high, at[2] + Math.sin(angle) * far + sway * 0.6];
      const glow = share * Math.sin(flow * Math.PI) * (0.55 + 0.45 * Math.sin(time * 9 + turn * 5));
      streaks.add(spot, Vec.add(spot, [0, 0.03 + size, 0]), size * wide, Vec.scale(color, glow), 1);
    });
  }

  planArcs({ count, last, size, lift, tilt }) {
    return this.many(count, (random, index) => {
      const lean = random.range(-tilt, tilt);
      const turn = random.range(0, TAU);
      return { at: (index / count) * last, size: size * random.range(0.65, 1.1), high: random.range(...lift), from: random.range(0, TAU), seed: random.range(0, 50), side: index % 2 ? 1 : -1, tilt: [Math.sin(turn) * lean, Math.cos(turn) * lean] };
    });
  }

  arcs(time, list, { life, wide, span, power }, heart = this.heart) {
    return list.flatMap(({ at, size, high, from, seed, side, tilt }) => {
      const age = (this.progress(time) - at) / life;
      if (age <= 0 || age >= 1) return [];
      const head = Track.ease('out', Math.min(1, age * 1.9));
      const start = from + side * span * Track.ease('in', age);
      return [{ heart: Vec.add(heart, [0, high, 0]), across: [size, tilt[0] * size, 0], along: [0, tilt[1] * size, size], from: start, to: from + side * span * Math.max(head, 0.02), wide: wide * (1 - age * 0.4), age: age * 0.8, seed, power: power * (1 - age * 0.5), cover: 0.55, lean: 1.8 }];
    });
  }

  static star(streaks, eye, at, size, color, turn = 0, points = 4) {
    for (let index = 0; index < points; index++) {
      const angle = turn + (index / points) * TAU;
      const reach = size * (index % 2 && points > 4 ? 0.5 : 1);
      const way = Vec.add(Vec.scale(eye.right, Math.cos(angle) * reach), eye.up, Math.sin(angle) * reach);
      streaks.add(at, Vec.add(at, way), size * 0.055, color, 0.7, size * 0.004);
    }
    streaks.add(at, Vec.add(at, eye.up, 0.01), size * 0.42, Vec.scale(color, 0.22), 1);
  }

  static bowPoints(hero) {
    const { reach, half } = hero.weapon;
    const tip = (side) => Frame.carry(hero.shell, [0, Math.sin(side * half) * reach, -Math.cos(half) * reach]);
    return { high: tip(1), low: tip(-1), grip: Frame.carry(hero.shell, [0, 0, -reach]) };
  }

  static bladePoint(hero, share) {
    const { reach } = hero;
    return Frame.carry(hero.shell, [0, 0.4 + (reach - 1.3) * share, 0]);
  }
}
