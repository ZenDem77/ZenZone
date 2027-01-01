import { YORI_STAR_HOME } from '../../../data/yori/ultimate.js';
import { YORI_SOLID } from '../../../data/yori/solid.js';
import { Easing } from '../../Easing.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { StarPlay } from './StarPlay.js';

const { home: HOME, wall: WALL, colors: COLORS } = YORI_SOLID;
const TAU = Math.PI * 2;
const UP = [0, 1, 0];

export class CutPlay extends StarPlay {
  constructor(script, scene, ground) {
    super(script, scene, ground);
    this.struckAt = this.place(scene.at);
    this.walls = this.many(YORI_SOLID.gust.seed + 1, WALL.count, (random, index) => ({ along: random.range(-1, 1) * WALL.reach, side: index % 2 ? 1 : -1, out: random.range(...WALL.out), high: random.range(0.3, 1), size: random.range(...WALL.size), seed: random.range(0, 40) }));
  }

  aimOf() {
    const { way } = this.scene;
    return [way.x, 0, way.y];
  }

  baseOf(name) {
    return name === 'hero' ? this.place(this.scene.at) : super.baseOf(name);
  }

  lampAt() {
    return Vec.add(this.struckAt, UP, 1.5);
  }

  slit(time) {
    const { line, open, apart, end } = this.beats;
    if (time < line) return super.slit();
    const wide = Easing.out(this.ramp(time, line, open)) * 0.42;
    return { uSlit: [this.struckAt[0], this.struckAt[2], wide, 1 - 0.75 * this.ramp(time, open, apart) - 0.25 * this.ramp(time, apart, end)], uSlitWay: this.aim };
  }

  glows(time, streaks) {
    const { line } = this.beats;
    const power = this.at(this.script.line, time);
    if (power > 0.01) {
      const grown = Easing.out(this.ramp(time, 0, line * 0.5)) * 70;
      const at = Vec.add(this.struckAt, UP, 1.05);
      const [from, to] = [-1, 1].map((side) => Vec.add(at, this.aim, grown * side));
      streaks.add(from, to, 0.05, Vec.scale(COLORS.hot, 26 * power), 0.1);
      streaks.add(from, to, 0.34, Vec.scale(COLORS.hot, 1.5 * power), 1);
    }
    this.spray(streaks, { at: Vec.add(this.struckAt, UP, 1.1), age: time - line, wide: 1.8, way: this.aim, power: 1.2 });
    this.spray(streaks, { at: Vec.add(this.struckAt, UP, 0.4), age: time - line - 0.05, wide: 1.5, way: Vec.add(this.aim, this.right, 0.6) });
  }

  dust(time, dust) {
    const age = time - this.beats.line;
    const share = age / WALL.time;
    if (share <= 0 || share >= 1) return;
    const across = [-this.aim[2], 0, this.aim[0]];
    this.few(this.walls).forEach(({ along, side, out, high, size, seed }) => {
      const at = Vec.add(Vec.add(this.struckAt, this.aim, along + age * 6), across, side * (0.4 + out * Easing.out(share)));
      dust.add([at[0], size * 0.5 + high * 5 * Math.sin(Math.min(1, share * 1.3) * Math.PI), at[2]], size * (0.5 + share), COLORS.dust, WALL.strength * (1 - share), seed, { stretch: 0.8, turn: seed });
    });
  }

  loose(time) {
    const { scene: { boss: { homing }, broken } } = this;
    if (!broken || !homing) return [];
    const { first, every, fly } = YORI_STAR_HOME;
    const goal = this.place(homing.goal(), 1.5);
    return [0, 1, 2, 3].filter((index) => index >= homing.caught).map((index) => {
      const angle = homing.turn + (index / 4) * TAU;
      const out = Easing.out(Math.min(1, homing.age / 0.25)) * HOME.burst;
      const share = Math.min(1, Math.max(0, (homing.age - first - index * every) / fly)) ** 2;
      const from = Vec.add(this.place(homing, HOME.high), [Math.cos(angle), 0.25 * (index % 2), Math.sin(angle)], out);
      const scale = HOME.size * (1 + 1.1 * (1 - share));
      const turn = angle + homing.age * HOME.spin;
      const x = [Math.cos(turn), 0, Math.sin(turn)];
      return { frame: Frame.of({ at: Vec.add(Vec.mix(from, goal, share), x, -scale * 0.5), x, z: [-Math.sin(turn), 0, Math.cos(turn)], scale }), heat: 1 - share };
    });
  }

  get backBlades() {
    return [0, 1, 2, 3].slice(0, this.scene.boss.homing?.caught ?? 0);
  }
}
