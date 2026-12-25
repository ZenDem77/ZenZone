import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Comfort } from '../../../systems/Comfort.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Track } from '../../worldEnd/Track.js';
import { Beats } from '../Beats.js';
import { InkReel } from '../InkReel.js';
import { Tempo } from '../Tempo.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Ruin } from './Ruin.js';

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
    this.beats = this.constructor.beats(ultimate);
    this.tempo = new Tempo(script.slow, SOLID_ULTIMATE.slow.steps);
    this.inking = false;
    this.random = new SeededRandom(this.settings.art.seed + 31);
    this.plan();
    this.planRubble();
    this.hung = this.planHung(script.slow.stones);
    this.ruin = new Ruin(this.wounds(), this.base, this.ruinAim);
  }

  static beats() {
    return Beats.common();
  }

  get reel() {
    return new InkReel(CONFIG.ultimate.impact.frames);
  }

  styleOf(index) {
    return this.script.ink[index].style ?? index;
  }

  plan() {}

  get view() {
    return SOLID_ULTIMATE.view;
  }

  sights() {
    const { tempo, script } = this;
    const slowly = SOLID_ULTIMATE.slow.looks.map((share) => tempo.at(tempo.length * share));
    return [...[0.45, 0.8, 1.1, 2.06, 2.45, 3.08, ...slowly].map((time) => this.shot(time)), ...script.ink.map((_, index) => this.still(index).shot)];
  }

  between({ at, look }, spot, high, top) {
    return { at: Vec.mix(at, Vec.add(spot, [0, high, 0.03]), top), look: Vec.mix(look, spot, top) };
  }

  flow(time) {
    return time;
  }

  breaks(time) {
    return time > this.beats.strikes;
  }

  fell() {
    return false;
  }

  others() {
    return [];
  }

  get base() {
    return this.heart;
  }

  get ruinAim() {
    return this.aim;
  }

  wounds() {
    return this.script.ruin;
  }

  planRubble() {
    const { chunks, passing, surge } = this.script.ruin;
    this.front = this.many(surge.count, (random, index) => ({ angle: ((index + random.range(-0.3, 0.3)) / surge.count) * TAU, speed: random.next(), lift: random.next(), wide: random.range(0.7, 1.4), turn: random.range(0, TAU), seed: random.range(0, 40) }));
    this.chunks = chunks.map(({ count, reach, size, up, out, spin }) => this.many(count, (random) => {
      const angle = random.range(0, TAU);
      return { way: [Math.cos(angle), 0, Math.sin(angle)], far: random.range(...reach), size: random.range(...size), up: random.range(...up), out: random.range(...out), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], turn: random.range(0, 6), spin: random.range(-spin, spin) };
    }));
    this.passing = this.many(passing.count, (random) => ({ side: random.range(0.45, 1) * (random.next() > 0.5 ? 1 : -1), lift: random.range(-0.6, 0.9), late: random.range(0, passing.late), size: random.range(...passing.size), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], turn: random.range(0, 6), spin: random.range(-9, 9) }));
  }

  rubble(time) {
    const { melt, fling, soil } = this.script.ruin;
    return { uMelt: Track.at(melt, time), uFling: fling, uSoil: soil };
  }

  static slim(eye, spot, size, loom = SOLID_ULTIMATE.ruin.loom) {
    const ahead = Vec.dot(Vec.add(spot, eye.at, -1), eye.forward);
    return Math.min(size, Math.max(0, ahead) * loom);
  }

  hurl(rocks, list, { at, from, pull, drag }, time, eye) {
    const age = time - from;
    if (age <= 0) return;
    const eased = (1 - Math.exp(-drag * age)) / drag;
    list.forEach(({ way, far, size, up, out, axis, turn, spin }) => {
      const flat = Vec.add(at, way, far + out * eased);
      const spot = [flat[0], Math.max(-size * 0.3, at[1] + up * eased - 0.5 * pull * age * age), flat[2]];
      rocks.add(spot, SolidPlay.slim(eye, spot, size), axis, turn + (spin * (1 - Math.exp(-4 * age))) / 4);
    });
  }

  pass(rocks, eye, time) {
    const { from, life, wide, high } = this.script.ruin.passing;
    this.passing.forEach(({ side, lift, late, size, axis, turn, spin }) => {
      const age = (time - from - late) / life;
      if (age <= 0 || age >= 1) return;
      const goal = Vec.add(Vec.add(Vec.add(eye.at, eye.right, side * wide), eye.up, lift * high), eye.forward, -2);
      const start = Vec.add(this.heart, [side * 2, 0.5, 0]);
      const spot = Vec.add(Vec.mix(start, goal, Track.ease('rest', age)), [0, Math.sin(age * Math.PI) * 1.4, 0]);
      rocks.add(spot, SolidPlay.slim(eye, spot, size), axis, turn + spin * age);
    });
  }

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
    const { at, orbit, look, fov, roll = [[0, 0]], from = 'hero', turned = false, slow = false, rides = false } = shots.findLast((shot) => time >= shot.start) ?? shots[0];
    const clock = slow ? this.tempo.since(time) : time;
    const base = Vec.add(from === 'heart' ? this.heart : [0, 0, 0], [0, rides ? this.ride(time) : 0, 0]);
    const place = (spot) => (turned ? this.local(spot, base) : Vec.add(base, spot));
    return { at: place(orbit ? SolidPlay.circle(orbit, clock) : Track.at(at, clock)), look: place(Track.at(look, clock)), fov: Track.at(fov, clock), roll: Track.at(roll, clock) };
  }

  static circle({ pivot = [0, 0, 0], angle, far, high }, clock) {
    const turn = (Track.at(angle, clock) * Math.PI) / 180;
    const reach = Track.at(far, clock);
    return Vec.add(pivot, [Math.sin(turn) * reach, Track.at(high, clock), Math.cos(turn) * reach]);
  }

  ride() {
    return 0;
  }

  hush(time) {
    return this.inking ? 0 : this.tempo.slowness(time);
  }

  loose(time) {
    return Math.max(0, time - this.tempo.snap);
  }

  still(index, held = 0) {
    const { exposure, drift, frames } = SOLID_ULTIMATE.ink;
    const { side, cut = SOLID_ULTIMATE.ink.cut } = frames[this.styleOf(index)];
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

  landings() {
    return [];
  }

  jog() {
    return [0, 0, 0];
  }

  shake(time) {
    return this.at('shake', time) + this.jolts().reduce((sum, [at, power]) => sum + (time >= at ? power * Math.exp(-(time - at) * 15) : 0), 0);
  }

  jolts() {
    return this.script.ruin.jolts;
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
    if (time < this.beats.strikes) return Track.at(this.script.lens.focus, time);
    const hush = this.hush(time);
    if (hush < 0.05) return null;
    const [strength, most] = this.script.slow.blur;
    const { at, look } = this.shot(time);
    const away = Vec.sub(this.subject(time), at);
    return [Math.max(0.6, Vec.dot(away, Vec.unit(Vec.sub(look, at)))), strength * hush, most];
  }

  subject() {
    return this.heart;
  }

  quiet(time, eye, lens) {
    const hush = this.hush(time);
    if (hush <= 0) return lens;
    const { ripple } = SOLID_ULTIMATE.slow;
    const { tint, bright } = this.script.slow;
    const age = this.tempo.since(time) / ripple.life;
    const spread = age < 1 ? this.ring(eye, this.subject(time), time, { ...ripple, from: time - age * ripple.life }) : {};
    return { ...lens, ...spread, uRush: lens.uRush * (1 - hush), uExposure: lens.uExposure * (1 + (Track.at(bright, this.tempo.since(time)) - 1) * hush), uHush: hush, uHushTint: tint };
  }

  planHung({ count, reach, size, high, from, out, spin }) {
    return this.many(count, (random) => {
      const angle = random.range(0, TAU);
      return { way: [Math.cos(angle), 0, Math.sin(angle)], far: reach[0] + (reach[1] - reach[0]) * Math.sqrt(random.next()), size: size[0] + (size[1] - size[0]) * random.next() ** 3, high: random.range(...high), from: random.range(...from), out: random.range(...out), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], turn: random.range(0, 6), spin: random.range(-spin, spin) };
    });
  }

  hang(time, rocks, eye) {
    const { rise, life } = this.script.slow.stones;
    const passed = this.tempo.since(time);
    const loose = this.loose(time);
    if (passed <= 0 || loose >= life) return;
    const blown = (1 - Math.exp(-7 * loose)) / 7;
    this.hung.forEach(({ way, far, size, high, from, out, axis, turn, spin }) => {
      const lift = Track.ease('rest', Track.ramp(passed, from, from + rise));
      if (lift <= 0) return;
      const flat = Vec.add(this.heart, way, far + out * blown);
      const spot = [flat[0], (high + 0.08 * Math.sin(passed * 1.7 + turn)) * lift - size * (1 - lift) + out * 0.35 * blown - 12 * loose * loose, flat[2]];
      rocks.add(spot, SolidPlay.slim(eye, spot, size, SOLID_ULTIMATE.slow.loom) * (1 - loose / life) * this.unveiled(eye, spot, time), axis, turn + spin * (passed + loose * 20));
    });
  }

  veil(time) {
    return [...this.subject(time), this.script.slow.veil * Math.min(1, this.hush(time) * 2)];
  }

  unveiled(eye, spot, time, room = 0) {
    const [x, y, z, reach] = this.veil(time);
    if (reach <= 0) return 1;
    const goal = Vec.sub([x, y, z], eye.at);
    const away = Vec.sub(spot, eye.at);
    const share = Vec.dot(away, goal) / Vec.dot(goal, goal);
    const wide = reach * Math.min(1, Math.max(0, share)) + room;
    const aside = share > 0 && share < 1 ? Track.smooth(Math.hypot(...Vec.add(away, goal, -share)), wide * 0.75, wide + 0.01) : 1;
    return aside * Track.smooth(Math.hypot(...away) - room, 1.4, 3.4);
  }

  gleam() {}

  static hoop(streaks, { at, across, along, reach, wide, color, seed = 0, steps = 44 }) {
    const point = (step) => Vec.add(Vec.add(at, across, Math.cos((step / steps) * TAU) * reach), along, Math.sin((step / steps) * TAU) * reach);
    for (let step = 0; step < steps; step++) {
      const shine = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((step / steps) * TAU * 3 + seed)) * (0.5 + 0.5 * Math.sin((step / steps) * TAU * 2 - seed * 1.7));
      streaks.add(point(step), point(step + 1), wide, Vec.scale(color, shine), 0.8);
    }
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

  beasts() {
    return {};
  }

  form() {
    return null;
  }

  stones(time, rocks, eye) {
    const { fall } = this.script.ruin;
    this.chunks.forEach((list) => this.hurl(rocks, list, { at: this.heart, from: this.beats.land, ...fall }, time, eye));
    this.pass(rocks, eye, time);
  }

  inkStones() {}

  comet(dust, bits, time, spotAt, { from, to, gap, reach, size, strength, heat, high = 0 }) {
    if (time <= from || time >= to) return;
    const fresh = Math.min(1, (time - from) / 0.05);
    const calm = 1 - SOLID_ULTIMATE.slow.cool * this.hush(time);
    bits.forEach(({ angle, speed, wide, turn, seed }) => {
      const late = speed * gap;
      const far = reach * (0.35 + speed * 0.9);
      const at = Vec.add(spotAt(Math.max(from, time - late)), [Math.cos(angle) * far, high + speed * reach * 1.6, Math.sin(angle) * far]);
      dust.add(at, size * wide * (0.6 + speed * 0.9), this.script.colors.smoke, strength * fresh * (1 - speed * 0.65), seed + time * 3, { turn: turn + time * 5, stretch: 1.1, heat: heat * calm * (1 - speed) ** 1.3 + 0.001 });
    });
  }

  surge(dust, time, { from, life, reach, size, strength }) {
    this.blast(dust, this.front, time, { at: this.heart, from, life, reach, high: 0.9, size, strength, shell: 0.88, fade: 0.8 });
  }

  toss(enemy, index, time, { high, lean, life, late = 0 }) {
    const age = Track.ramp(time, this.beats.land + late, this.beats.land + late + life);
    if (age <= 0 || age >= 1 || !this.hits(enemy)) return { lift: 0, lean: 0 };
    const rise = Track.ease('out', Math.min(1, age * 1.7)) * (1 - Track.ease('in', Track.ramp(age, 0.45, 1)));
    return { lift: high * rise * (0.75 + 0.25 * Math.sin(index * 2.3)), lean: lean * rise * (index % 2 ? 1 : -1) * (0.7 + 0.3 * Math.cos(index * 1.7)) };
  }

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

  blast(dust, bits, time, { at, from, life, reach, high, size, strength, shell = 0.2, heat = 0, color = heat ? this.script.colors.smoke : this.script.colors.dust, cool = 3, fade = 1.4 }) {
    const age = (time - from) / life;
    if (age <= 0 || age >= 1) return;
    const out = Track.ease('out', age);
    bits.forEach(({ angle, speed, lift, wide, turn, seed }) => {
      const far = reach * (shell + (1 - shell) * speed) * out;
      const up = high * lift * lift * out;
      dust.add([at[0] + Math.cos(angle) * far, at[1] + up + size * 0.3, at[2] + Math.sin(angle) * far], size * wide * (0.4 + out), color, strength * Math.min(1, age * 14) * (1 - age) ** fade, seed, { turn: turn + age, stretch: 1.2, heat: 0.001 + heat * (1 - age) ** cool });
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
