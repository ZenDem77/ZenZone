import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { YORI_SOLID } from '../../../data/yori/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Comfort } from '../../../systems/Comfort.js';
import { Smoothness } from '../../../systems/Smoothness.js';
import { BreathPlay } from '../../pash/solid/BreathPlay.js';
import { Jolt } from '../../worldEnd/Jolt.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Track } from '../../worldEnd/Track.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const { view: VIEW, poses: POSES, cloth: CLOTH, colors: COLORS, light: LIGHT, moon: MOON, cover: COVER, trail: TRAIL, sparks: SPARKS } = YORI_SOLID;
const { unit } = SOLID_ULTIMATE;
const TAU = Math.PI * 2;
const ZERO = [0, 0, 0];
const UP = [0, 1, 0];

export class StarPlay {
  constructor(script, scene, ground) {
    Object.assign(this, { script, scene, ground, view: { ...VIEW, ...script.view }, kept: new Map(), span: 1 });
    this.beats = { start: 0, ...StarPlay.beatsOf(scene.beats) };
    this.order = Object.keys(this.beats);
    this.aim = this.aimOf();
    this.aimYaw = BreathPlay.yawOf(this.aim);
    this.turn = this.aim[0] >= 0 ? 1 : -1;
    this.right = Vec.scale([-this.aim[2], 0, this.aim[0]], this.turn);
    this.tiltAxis = Vec.cross(this.aim, UP);
    this.sparks = this.many(SPARKS.seed, SPARKS.each, (random) => ({ angle: random.range(0, TAU), speed: random.range(...SPARKS.speed), up: random.range(...SPARKS.up), size: random.range(...SPARKS.size), life: random.range(0.5, 1) * SPARKS.life }));
  }

  static beatsOf({ locks = [], ...beats }) {
    const all = { ...beats, ...Object.fromEntries(locks.map((at, index) => [`lock${index + 1}`, at])), ...(locks.length ? { second: locks[0] + 0.02 } : {}) };
    return Object.fromEntries(Object.entries(all).sort(([, a], [, b]) => a - b));
  }

  static blend(a, b, share) {
    if (share <= 0) return a;
    if (share >= 1) return b;
    const column = (matrix, index) => [0, 1, 2].map((row) => matrix[index * 4 + row]);
    const long = Vec.length(column(a, 0)) + (Vec.length(column(b, 0)) - Vec.length(column(a, 0))) * share;
    const x = Vec.unit(Vec.mix(Vec.unit(column(a, 0)), Vec.unit(column(b, 0)), share));
    const loose = Vec.mix(Vec.unit(column(a, 1)), Vec.unit(column(b, 1)), share);
    const y = Vec.unit(Vec.add(loose, x, -Vec.dot(loose, x)));
    return Frame.of({ at: Vec.mix(column(a, 3), column(b, 3), share), x, y, z: Vec.cross(x, y), scale: long });
  }

  aimOf() {
    const { scene: { boss, player } } = this;
    const way = [player.x - this.home.x, 0, player.y - this.home.y];
    return Vec.length(way) > 1 ? Vec.unit(way) : [Math.cos(boss.angle), 0, Math.sin(boss.angle)];
  }

  get home() {
    return this.scene.boss;
  }

  many(seed, count, build) {
    const random = new SeededRandom(seed);
    return Array.from({ length: count }, (_, index) => build(random, index));
  }

  few(list) {
    return list.slice(0, Math.ceil(list.length * Smoothness.look.sparks));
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

  ramp(time, from, to) {
    return Track.ramp(time, from, to);
  }

  place(body, high = 0) {
    return this.ground.place(body, high);
  }

  local([side, high, ahead], base = ZERO) {
    return Vec.add(Vec.add([base[0], base[1] + high, base[2]], this.right, side), this.aim, ahead);
  }

  get bossAt() {
    return this.place(this.scene.boss, this.scene.lift / unit);
  }

  get heroAt() {
    return this.place(this.scene.player, this.scene.body.lift / unit);
  }

  baseOf(name) {
    return name === 'hero' ? this.place(this.scene.player) : this.place(this.home);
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
    const put = (keys) => {
      const [side, high, ahead] = Track.at(keys, share);
      const wide = spans ? 1 + (this.span - 1) * Track.smooth(ahead, 8, 40) : 1;
      return this.local([side * wide, high, ahead * wide], from);
    };
    return { at: put(at), look: put(look), fov: Track.at(fov, share), roll: Track.at(roll, share) * this.turn };
  }

  get leaves() {
    return true;
  }

  fades(name, time) {
    if (!this.leaves) return 0;
    const { end } = this.beats;
    const [from, to] = this.view[name];
    return Track.smooth(time, end - from, end - to);
  }

  top(time) {
    return Math.max(1 - Track.smooth(time, ...this.view.dive), this.fades('leave', time));
  }

  plain(time) {
    return Math.max(1 - Track.smooth(time, ...this.view.plainIn), this.fades('plainOut', time));
  }

  opacity(time) {
    const { end } = this.beats;
    const gone = this.leaves ? this.fades('fadeOut', time) : Track.smooth(time, end - this.view.out[0], end - this.view.out[1]);
    return Track.smooth(time, ...this.view.in) * (1 - gone);
  }

  jolt(time) {
    const amount = this.at(this.script.shake, time);
    return [1, 4, 9].map((seed) => Jolt.at(time, YORI_SOLID.shake.rate, seed, amount));
  }

  posed(time) {
    const keys = this.keyed(this.script.pose);
    const next = keys.findIndex(([start]) => start > time);
    const mixed = (a, b, share) => ({ ...BreathPlay.mixed(POSES[a], POSES[b], share), sink: (POSES[a].sink ?? 0) * (1 - share) + (POSES[b].sink ?? 0) * share });
    if (next === 0) return mixed(keys[0][1], keys[0][1], 0);
    if (next < 0) return mixed(keys.at(-1)[1], keys.at(-1)[1], 0);
    const [from, a, ease] = keys[next - 1];
    const [to, b] = keys[next];
    return mixed(a, b, Track.ease(ease, (time - from) / (to - from)));
  }

  bossYaw() {
    return this.aimYaw;
  }

  yori(time, top) {
    const pose = this.posed(time);
    const flat = Track.smooth(top, 0.5, 1);
    const turn = Math.atan2(Math.sin(Math.PI - this.aimYaw), Math.cos(Math.PI - this.aimYaw));
    const { rate, still } = CLOTH;
    const strong = this.at(this.script.wind, time);
    const [x, y, z] = this.bossAt;
    return {
      ...pose, at: [x, y * (1 - top), z], yaw: this.bossYaw(time) + turn * flat, lean: pose.lean * (1 - top), sink: pose.sink * (1 - top), mask: this.scene.boss.maskLook,
      rise: Math.max(0.05, 1 - flat * 0.95), head: { ...pose.head, pitch: pose.head.pitch * (1 - flat) + flat * Math.PI * 0.46 },
      sway: [Math.sin(time * rate * 2.3) * still[1] + Math.sin(time * 19) * strong * 0.12, still[0] + strong], flutter: Math.sin(time * 23) * strong * 0.16, breath: pose.breath + Math.sin(time * 2.1) * 0.008,
    };
  }

  heroAim() {
    return Vec.scale(this.aim, -1);
  }

  hero(time, top) {
    const { player, body } = this.scene;
    const rise = Math.max(0.05, 1 - top);
    const flat = Track.smooth(top, 0.5, 1);
    const facing = BreathPlay.yawOf(this.heroAim());
    const seen = Math.atan2(-Math.cos(player.aimAngle), -Math.sin(player.aimAngle));
    const turn = Math.atan2(Math.sin(seen - facing), Math.cos(seen - facing));
    const { lean, wind, guard } = this.script.hero;
    return { at: this.place(player, (body.lift / unit) * (1 - top)), yaw: facing + turn * flat, pitch: (this.at(lean, time) - body.spin * Math.sign(this.scene.way?.x || 1)) * rise, roll: 0, rise, wind: this.at(wind, time), guard: this.at(guard, time) * rise, time, armed: true };
  }

  starAt(time, star) {
    return this.place(star, this.at(this.script.star.high, time));
  }

  star(time) {
    const { star } = this.scene;
    if (!star || this.scene.broken) return null;
    const size = (star.radius / unit) * this.at(this.script.star.size, time);
    return this.starFrame({ at: this.starAt(time, star), size, turn: star.turn, tilt: this.at(this.script.star.tilt, time), wide: star.wide ?? 1, curl: star.curl ?? 1, heat: star.heat ?? 1, blur: star.blur ?? 0 });
  }

  starFrame({ at, size, turn, tilt, ...look }) {
    const tipped = (vector) => Vec.turn(vector, this.tiltAxis, tilt);
    const [x, y, z] = [[1, 0, 0], UP, [0, 0, 1]].map(tipped);
    const spun = (angle) => [Vec.add(Vec.scale(x, Math.cos(angle)), z, Math.sin(angle)), Vec.add(Vec.scale(z, Math.cos(angle)), x, -Math.sin(angle))];
    const frame = (angle = turn, scale = size) => {
      const [along, across] = spun(angle);
      return Frame.of({ at, x: along, y, z: across, scale });
    };
    return { ...look, at, size, turn, axes: { x, y, z }, flat: Frame.of({ at, x, y, z, scale: size }), blades: [0, 1, 2, 3].map((index) => frame(turn + (index / 4) * TAU)), hub: frame(-turn * 1.7), spun };
  }

  trails(star) {
    const way = Math.sign(star.blur);
    const strong = Math.min(1, Math.abs(star.blur));
    if (strong < 0.06) return [];
    const layers = TRAIL.layers.slice(0, Smoothness.look.sparks < 0.6 ? 1 : TRAIL.layers.length);
    return layers.flatMap(([reach, thick, power], layer) => [0, 1, 2, 3].map((blade) => ({
      uTrail: [star.turn + (blade / 4) * TAU - 0.16 - layer * 0.02, way * TRAIL.span * strong, reach, thick], uTrailSet: [power * strong, blade * 3.1 + layer],
    })));
  }

  loose() {
    return [];
  }

  edge() {
    const { edge } = this.scene.star ?? {};
    return edge ? Vec.scale(Tint.linear(edge), 1.1) : COLORS.hot;
  }

  lamps(time) {
    const star = this.star(time);
    const power = this.at(this.script.lamp, time);
    const at = star?.at ?? this.lampAt(time);
    return [{ at: Vec.add(at, [0, -0.06 * (star?.size ?? 0), 0]), power, color: [1, 0.3, 0.19] }, ...this.extraLamps(time)];
  }

  lampAt() {
    return this.local([0, 2, 0], this.bossAt);
  }

  extraLamps() {
    return [];
  }

  cover(time) {
    const star = this.star(time);
    if (!star) return { uCover: [0, 0, 0, 0], uStarAt: [0, 0, 0, 1], uStarX: [1, 0, 0], uStarY: UP, uStarZ: [0, 0, 1], uCoverWay: UP };
    const [x, z] = star.spun(star.turn);
    return { uCover: [this.at(this.script.cover, time) * COVER.strength, COVER.blur * Math.min(1, Math.abs(star.blur)), 2.5, 0], uStarAt: [...star.at, star.size], uStarX: x, uStarY: star.axes.y, uStarZ: z, uCoverWay: Vec.unit(LIGHT.shadow) };
  }

  slit() {
    return { uSlit: [0, 0, 0, 0], uSlitWay: this.aim };
  }

  rays() {
    return [];
  }

  spray(streaks, { at, age, color = COLORS.hot, power = 1, wide = 1, way = null }) {
    if (age <= 0 || age > SPARKS.life) return;
    this.few(this.sparks).forEach(({ angle, speed, up, size, life }, index) => {
      if (age > life) return;
      const out = way ? Vec.unit(Vec.add(way, [Math.cos(angle) * 0.7, 0.3 + (index % 5) * 0.12, Math.sin(angle) * 0.7])) : [Math.cos(angle), 0.1, Math.sin(angle)];
      const spot = (when) => Vec.add(Vec.add(at, out, speed * wide * when), UP, up * when - (SPARKS.pull * when * when) / 2);
      const [from, to] = [spot(Math.max(0, age - 0.03)), spot(age)];
      if (to[1] > 0) streaks.add(from, to, size * 0.4 * wide, Vec.scale(color, (1 - age / life) * 5 * power), 0.5, size * wide);
    });
  }

  glows(time, streaks) {
    this.sand(time, streaks);
  }

  sand() {}

  dust() {}

  ringOf(dust, { at, age, settings, scale = 1 }) {
    const { puffs, time, reach: [near, far], size: [small, big], strength } = settings;
    const share = age / time;
    if (share <= 0 || share >= 1) return;
    const count = Math.ceil(puffs * Math.max(0.5, Smoothness.look.sparks));
    for (let index = 0; index < count; index++) {
      const angle = ((index + 0.5 * Math.sin(index * 5.3)) / count) * TAU;
      const reach = (near + (far - near) * (1 - (1 - share) ** 2.4)) * (0.88 + 0.24 * Math.abs(Math.sin(index * 3.7))) * scale;
      const wide = (small + (big - small) * share) * scale;
      dust.add([at[0] + Math.cos(angle) * reach, at[1] + wide * (0.3 + 0.35 * share), at[2] + Math.sin(angle) * reach], wide, COLORS.dust, strength * (1 - share) ** 1.4, index * 2.3, { stretch: 1.25, turn: index });
    }
  }

  light(time, eye) {
    const { from, key, ambient, bounce, rim, face, haze } = LIGHT;
    const dark = this.at(this.script.dark, time);
    return {
      uKey: Vec.unit(from), uKeyColor: Vec.scale(key, dark), uAmbient: Vec.scale(ambient, 0.35 + 0.65 * dark), uBounce: Vec.scale(bounce, 0.35 + 0.65 * dark), uRimColor: Vec.scale(rim, 0.5 + 0.5 * dark), uFaceColor: Vec.scale(face, 0.6 + 0.4 * dark),
      uFace: Vec.unit(Vec.add(Vec.add(Vec.scale(eye.forward, -1), eye.up, 0.35), eye.right, 0.3)), uHazeColor: Vec.scale(haze.color, 0.25 + 0.75 * dark), uHaze: haze.rate, uDark: 0.3 + 0.7 * dark,
    };
  }

  moon() {
    return { uMoonDir: Vec.unit(MOON.toward), uMoon: [MOON.size, MOON.power, 0, 0] };
  }

  front() {
    return [0, 0];
  }

  swirl() {
    return 0;
  }

  air(time) {
    const star = this.star(time);
    const dark = this.at(this.script.dark, time);
    const [open, power] = this.front(time);
    return {
      uHeart: this.place(this.home), uShaft: [this.at(this.script.mist, time), this.swirl(time), open, power], uAim: this.aim, uBound: [66, 15],
      uBolt: [...(star?.at ?? this.lampAt(time)), Math.sqrt(this.at(this.script.lamp, time)) * 0.9], uDeepColor: Vec.scale([0.62, 0.3, 0.22], 0.3 + 0.7 * dark),
    };
  }

  lens(time) {
    const { exposure, rush, split, hush } = this.script.lens;
    return { uExposure: 1.12 * (1 + Comfort.flash(this.at(exposure, time) - 1)), uRush: this.at(rush, time), uSplit: this.at(split, time), uHush: this.at(hush, time), uHushTint: [1.04, 0.94, 0.96] };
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

  get backBlades() {
    return [];
  }

  get numbersFor() {
    return [];
  }
}
