import { CONFIG } from '../../data/config.js';
import { AGONY_CALM_INK, AGONY_INK, AGONY_LOOK, AGONY_TIMES, AGONY_TRACKS } from '../../data/reaper/agony.js';
import { LENS } from '../../data/worldEnd/lens.js';
import { Comfort } from '../../systems/Comfort.js';
import { Track } from '../worldEnd/Track.js';
import { Canvas3D } from '../worldEnd/solid/gl/Canvas3D.js';
import { Eye } from '../worldEnd/solid/gl/Eye.js';
import { Program } from '../worldEnd/solid/gl/Program.js';
import { Texture } from '../worldEnd/solid/gl/Texture.js';
import { SCREEN_VERTEX } from '../worldEnd/solid/shaders/common.js';
import { EYE } from './shaders/eye.js';
import { FIGURE } from './shaders/figure.js';
import { FINISH, GROW, SHRINK } from './shaders/finish.js';
import { FLIGHT } from './shaders/flight.js';
import { WORLD } from './shaders/world.js';

const { units } = LENS;
const { eye: EYE_LOOK, figure: FIGURE_LOOK, flight: FLIGHT_LOOK, world: WORLD_LOOK, melt: MELT, lens: LENSES } = AGONY_LOOK;
const FRAGMENTS = { eye: EYE, figure: FIGURE, flight: FLIGHT, world: WORLD, shrink: SHRINK, grow: GROW, lens: FINISH };

export class AgonyPicture {
  constructor(level) {
    this.kind = 'agony';
    this.canvas = new Canvas3D();
    this.programs = {};
    this.noise = null;
    this.play = null;
    this.version = 'full';
    this.ground = { origin: { x: 0, y: 0 } };
    this.tune(level);
  }

  static levels = AGONY_LOOK.levels;

  static sources() {
    return Object.fromEntries(Object.entries(FRAGMENTS).map(([name, fragment]) => [name, [SCREEN_VERTEX, fragment]]));
  }

  get gl() {
    return this.canvas.gl;
  }

  get lost() {
    return this.canvas.lost;
  }

  tune(level) {
    this.level = level;
    this.canvas.resize(level.size);
  }

  compile(name) {
    this.programs[name] = new Program(this.gl, name, SCREEN_VERTEX, FRAGMENTS[name]);
  }

  settle() {
    const programs = Object.values(this.programs);
    if (!programs.every((program) => program.isDone(this.canvas.parallel))) return false;
    programs.forEach((program) => program.check());
    return true;
  }

  build() {
    this.noise = Texture.noise(this.gl, units.noise, LENS.noiseSeed);
  }

  sow() {}

  dress() {}

  open(state, { origin, full = true }) {
    this.version = full ? 'full' : 'quick';
    this.ground = { origin };
    this.play = { version: this.version, times: this.times };
    return this.play;
  }

  get times() {
    return AGONY_TIMES[this.version];
  }

  get tracks() {
    return AGONY_TRACKS[this.version];
  }

  kindAt(time) {
    const { ink = Infinity, flight, world } = this.times;
    if (time < Math.min(ink, flight)) return 'eye';
    if (time < flight) return 'figure';
    return time < world ? 'flight' : 'world';
  }

  shots(time) {
    const { flight, world } = this.times;
    const kind = this.kindAt(time);
    const blend = (start, from, length) => (time < start + length ? [{ kind: from, share: 1 }, { kind, share: Track.smooth(time, start, start + length) }] : [{ kind, share: 1 }]);
    if (kind === 'flight') return blend(flight, this.version === 'full' ? 'figure' : 'eye', MELT.flight);
    if (kind === 'world') return blend(world, 'flight', MELT.world);
    return [{ kind, share: 1 }];
  }

  shotOf(kind, time) {
    return this[`${kind}Shot`](time);
  }

  eyeShot(time) {
    const { eye } = this.tracks;
    const at = (name) => Track.at(eye[name], time);
    const { rate, size, pupil } = EYE_LOOK.tremble;
    const shake = at('shake') * (0.25 + 0.75 * Comfort.shake);
    const jolt = [Math.sin(time * rate * 5.1) + Math.sin(time * rate * 8.3), Math.sin(time * rate * 6.7) + Math.cos(time * rate * 9.1)].map((value) => value * size * 0.5 * shake);
    const red = at('red');
    return {
      camera: { at: [EYE_LOOK.at[0] + jolt[0], EYE_LOOK.at[1] + jolt[1], at('far')], look: [EYE_LOOK.look[0] + jolt[0] * 0.6, EYE_LOOK.look[1] + jolt[1] * 0.6, EYE_LOOK.look[2]], fov: at('fov'), roll: at('roll') },
      look: {
        uKey: EYE_LOOK.key, uKeyColor: at('key'), uFill: EYE_LOOK.fill, uGaze: [at('gaze'), -0.02 * shake], uOpen: Math.max(0, at('open')), uRed: red,
        uPupil: Math.max(0.03, at('pupil') + Math.sin(time * rate * 2.3) * pupil * shake), uBlade: at('blade'), uVeins: at('veins'),
      },
      lens: { ...LENSES.eye, uBloom: LENSES.eye.uBloom + (AGONY_LOOK.redBloom - LENSES.eye.uBloom) * red },
    };
  }

  figureShot(time) {
    const { figure } = this.tracks;
    const { ink, figure: shown } = this.times;
    const frame = time < shown && time >= ink ? AGONY_INK.findIndex(({ until }) => time < until) : -1;
    const tones = Comfort.reduceFlashes ? AGONY_CALM_INK : AGONY_INK[Math.max(0, frame)];
    return {
      camera: { at: Track.at(figure.at, time), look: FIGURE_LOOK.look, fov: Track.at(figure.fov, time), roll: Track.at(figure.roll, time) },
      look: { uGlowAt: FIGURE_LOOK.glow, uWind: 1 },
      lens: { ...LENSES.figure, uInk: frame < 0 ? 0 : 1, uInkSeed: frame + 1, uFocus: [0.52, 0.56], uPaper: tones.paper, uLine: tones.line, uHalf: tones.half, uRush: Track.at(this.tracks.rush, time) },
    };
  }

  flightShot(time) {
    const { high: heights, spin, rush } = this.tracks;
    const { fov, sun, wind, tilt } = FLIGHT_LOOK;
    const high = Math.exp(Track.at(heights.map(([at, value, ease]) => [at, Math.log(value), ease]), time));
    const strength = Track.at(rush, time);
    return {
      camera: { at: [0, high, high * tilt], yaw: Track.at(spin, time), pitch: -89.9, fov },
      look: { uHigh: high, uRushing: time * 1.6, uSoft: Math.min(1, strength * 6) * wind, uSun: sun },
      lens: { ...LENSES.flight, uRush: strength },
    };
  }

  worldShot(time) {
    const { far, spread, lid } = this.tracks;
    return {
      camera: { at: [0, 0.3 * Math.min(1, Track.at(far, time) / 2.72), Track.at(far, time)], look: [0, 0.02, 0], fov: WORLD_LOOK.fov },
      look: { uSpread: Track.at(spread, time), uLid: Track.at(lid, time), uSun: WORLD_LOOK.sun, uSteps: this.level.steps },
      lens: LENSES.world,
    };
  }

  render(time) {
    const shots = this.shots(time);
    if (shots.length === 1) return this.draw(shots[0].kind, time);
    this.mixed ??= document.createElement('canvas');
    const { width, height } = this.canvas;
    if (this.mixed.width !== width || this.mixed.height !== height) Object.assign(this.mixed, { width, height });
    const ctx = this.mixed.getContext('2d');
    for (const { kind, share } of shots) {
      ctx.globalAlpha = share;
      ctx.drawImage(this.draw(kind, time), 0, 0);
    }
    return this.mixed;
  }

  draw(kind, time) {
    const { canvas, programs, noise } = this;
    const { camera, look, lens } = this.shotOf(kind, time);
    noise.bind();
    canvas.begin();
    programs[kind].use({ ...new Eye(camera, CONFIG.canvas, canvas.size).uniforms, uNoise: { unit: units.noise }, uTime: time, ...look });
    canvas.cover();
    canvas.finish(programs, lens);
    return canvas.element;
  }

  free() {
    this.noise?.free();
    Object.values(this.programs).forEach((program) => program.free());
    this.canvas.drop();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext?.();
  }
}
