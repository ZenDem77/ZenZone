import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { YORI_STAR_REMAINS } from '../../../data/yori/ultimate.js';
import { YORI_SOLID } from '../../../data/yori/solid.js';
import { Easing } from '../../Easing.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { StarPlay } from './StarPlay.js';

const { remains: REMAINS, ring: RING, leap: LEAP, colors: COLORS, sparks: SPARKS } = YORI_SOLID;
const { unit } = SOLID_ULTIMATE;
const UP = [0, 1, 0];
const HIT = { ...RING, reach: [1.5, 24], size: [0.9, 2.8], time: 0.9, strength: 0.13 };

export class AnswerPlay extends StarPlay {
  aimOf() {
    const { way } = this.scene;
    return [way.x, 0, way.y];
  }

  touch() {
    const { scene: { player } } = this;
    return Vec.add(this.place(player, 1.05), this.aim, -0.9);
  }

  lampAt() {
    return this.place(this.scene.boss, 2);
  }

  extraLamps(time) {
    const { hold, push } = this.beats;
    if (time > push) return [];
    return [{ at: this.touch(), power: (time < hold ? 9 : 16) * (0.75 + 0.25 * Math.sin(time * 90)), color: COLORS.gold }];
  }

  loose(time) {
    const { scene: { remains, star }, beats: { struck } } = this;
    if (time < struck || !remains) return [];
    const age = time - struck;
    const share = Math.min(1, age / YORI_STAR_REMAINS.time);
    const gone = Easing.out(share);
    const heart = this.place(this.scene.boss, 1.8);
    return remains.blades.map((blade, index) => {
      const { angle } = blade;
      const goal = this.place(blade);
      const size = (star.radius / unit) * 0.6 + (REMAINS.size - (star.radius / unit) * 0.6) * gone;
      const out = [Math.cos(angle), 0, Math.sin(angle)];
      if (share >= 1) {
        const shake = Math.sin(age * 55) * 0.1 * Math.max(0, 1 - (age - YORI_STAR_REMAINS.time) / 0.35);
        return { frame: AnswerPlay.stuck(goal, out, size, shake, 1 - this.top(time) * 0.9), heat: 0 };
      }
      const spun = angle + share * REMAINS.spin * (index % 2 ? 1 : -1);
      const at = Vec.add(Vec.mix(heart, goal, gone), UP, Math.sin(share * Math.PI) * REMAINS.rise * (1 + (index % 2) * 0.3));
      const axis = Vec.cross(UP, out);
      const x = Vec.turn(out, axis, spun);
      return { frame: Frame.of({ at: Vec.add(at, x, -size * 0.5), x, y: axis, z: Vec.cross(x, axis), scale: size }), heat: 1 - share };
    });
  }

  static stuck(goal, out, size, shake, tall) {
    const x = Vec.unit(Vec.add(UP, out, REMAINS.lean + shake));
    const y = Vec.unit(Vec.cross(x, Vec.cross(UP, out)));
    return Frame.of({ at: Vec.add(goal, [0, -size * REMAINS.sink * tall, 0]), x: Vec.scale(x, tall), y, z: Vec.cross(x, y), scale: size });
  }

  glows(time, streaks) {
    const { hold, push, struck } = this.beats;
    if (time < push) for (let wave = 0; wave < 5; wave++) {
      const age = ((time + wave * 0.1) % SPARKS.life) + 0.001;
      if (age < time + 0.02) this.spray(streaks, { at: this.touch(), age, color: COLORS.gold, power: time < hold ? 0.8 : 1.3, way: Vec.add(Vec.scale(this.aim, 0.5), this.right, wave % 2 ? 1 : -1) });
    }
    this.spray(streaks, { at: this.place(this.scene.boss, 1.8), age: time - struck, wide: 2.2, power: 1.4 });
    this.spray(streaks, { at: this.place(this.scene.boss, 1.2), age: (time - struck) * 0.7, wide: 1.5, color: COLORS.glow });
  }

  front(time) {
    const age = time - this.beats.struck;
    return age <= 0 || age > 0.9 ? [0, 0] : [1.5 + 26 * (1 - (1 - age / 0.9) ** 2), 0.25 * (1 - age / 0.9)];
  }

  dust(time, dust) {
    const { beats: { push, struck }, scene: { remains, boss, player } } = this;
    this.ringOf(dust, { at: this.place(boss), age: time - struck, settings: HIT });
    this.ringOf(dust, { at: this.place(player), age: time - push, settings: { ...LEAP, reach: [0.6, 5], size: [0.5, 1.6] } });
    remains?.blades.forEach((blade) => this.ringOf(dust, { at: this.place(blade), age: time - struck - YORI_STAR_REMAINS.time, settings: { ...LEAP, puffs: 7, reach: [0.3, 2.2], size: [0.3, 0.9] } }));
  }
}
