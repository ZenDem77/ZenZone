import { DAGGER_PLACE } from '../../../data/dagger/place.js';
import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../worldEnd/Track.js';
import { SolidPlay } from '../../ultimates/solid/SolidPlay.js';
import { DaggerGrips } from './DaggerGrips.js';

const { unit } = SOLID_ULTIMATE;
const { over, standing: STANDING } = DAGGER_SOLID;
const DEGREES = Math.PI / 180;

export class DaggerPlay extends SolidPlay {
  constructor(script, ultimate, ground) {
    super(script, { ...ultimate, settings: { ...ultimate.settings, art: { seed: DAGGER_PLACE.seed } } }, ground);
  }

  static beats({ settings }) {
    return settings.solid.script.beats;
  }

  get view() {
    return { ...SOLID_ULTIMATE.view, ...this.script.view };
  }

  get full() {
    return (this.reach + over) / unit;
  }

  wounds() {
    return this.script.ruin;
  }

  breaks() {
    return false;
  }

  sights() {
    return this.script.sights.map((time) => this.shot(time));
  }

  yaw() {
    return this.aimYaw;
  }

  shotAt(time) {
    const { shots } = this.script;
    return shots.findLast(({ start }) => time >= start) ?? shots[0];
  }

  shot(time) {
    const { orbit, spun, look } = this.shotAt(time);
    if (!spun) return super.shot(time);
    const turn = Math.atan2(this.aim[0], this.aim[2]) + Track.at(orbit.angle, time) * DEGREES;
    const far = Track.at(orbit.far, time);
    const { fov, roll } = super.shot(time);
    return { at: Vec.add(this.heart, [Math.sin(turn) * far, Track.at(orbit.high, time), Math.cos(turn) * far]), look: Vec.add(this.heart, Track.at(look, time)), fov, roll };
  }

  hero(time, top) {
    const { lean, squat, wind, grips, look } = this.script.hero;
    const rise = Math.max(0.05, 1 - top);
    return { at: [0, 0, 0], yaw: this.yaw(time), pitch: Track.at(lean, time) * rise, rise: rise * Track.at(squat, time), wind: Track.at(wind, time), time, look: Track.at(look, time) * rise, grip: { ...DaggerGrips.at(grips, time), share: Track.smooth(rise, 0.35, 0.85) } };
  }

  wings(time) {
    return Track.at(this.script.hero.wings, time);
  }

  light(time) {
    const { haze } = this.script.light;
    return { ...super.light(time), uHazeColor: Track.at(haze, time), uHaze: this.at('hazed', time) };
  }

  brightness(time) {
    return Track.at(this.script.lens.exposure, time);
  }

  lens(time, eye) {
    return { ...super.lens(time), ...eye.uniforms, uDrain: this.drain(time), uDark: this.dark(time) };
  }

  focus(time) {
    const focus = Track.at(this.script.lens.focus, time);
    return focus[1] > 0.1 ? focus : null;
  }

  heat(time) {
    return this.at('heat', time);
  }

  drain(time) {
    const { share, reach, soft, dark } = this.script.drain;
    return [Track.at(share, time), Track.at(reach, time), soft, Track.at(dark, time)];
  }

  radius() {
    return this.full;
  }

  dark(time) {
    return [this.middle[0], this.middle[2], this.radius(time), this.full];
  }

  flames(time) {
    return { middle: this.middle, radius: this.radius(time), size: 1 };
  }

  sky(time) {
    return { ...super.sky(time), uOpen: [this.at('night', time), 0] };
  }

  air(time) {
    const thick = this.at('mist', time);
    return thick > 0.01 ? { uHeart: this.middle, uShaft: [thick, 0, 0, 0], uAim: this.aim, uBound: [30, 9] } : null;
  }

  veil(time) {
    return [...this.subject(time), this.shotAt(time).veil ?? 0];
  }

  shades() {
    return [];
  }

  chains() {}

  bolts() {}

  static standing() {
    return Array.from({ length: STANDING.count }, (_, index) => ({ angle: (STANDING.first + (index * 360) / STANDING.count) * DEGREES, order: (index * 5) % STANDING.count, phase: index * 1.9 }));
  }

  foot(angle, radius = this.full) {
    return Vec.add(this.middle, [Math.cos(angle), 0, Math.sin(angle)], radius);
  }

  static seeded(seed, count, build) {
    const random = new SeededRandom(seed);
    return Array.from({ length: count }, (_, index) => build(random, index));
  }
}
