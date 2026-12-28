import { DEEP } from '../../data/kiyo/deep.js';
import { LENS } from '../../data/worldEnd/lens.js';
import { FINISH, GROW, SHRINK } from '../agony/shaders/finish.js';
import { Canvas3D } from '../worldEnd/solid/gl/Canvas3D.js';
import { Program } from '../worldEnd/solid/gl/Program.js';
import { Texture } from '../worldEnd/solid/gl/Texture.js';
import { SCREEN_VERTEX } from '../worldEnd/solid/shaders/common.js';
import { DeepClock } from './DeepClock.js';
import { DeepView } from './DeepView.js';
import { NightShore } from './NightShore.js';
import { DEEP_WATER } from './shaders/deep.js';

const { units } = LENS;
const FRAGMENTS = { deep: DEEP_WATER, shrink: SHRINK, grow: GROW, lens: FINISH };

export class DeepPicture {
  constructor(level) {
    this.canvas = new Canvas3D();
    this.programs = {};
    this.noise = null;
    this.shore = null;
    this.tune(level);
  }

  static programNames = Object.keys(FRAGMENTS);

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

  build() {
    this.noise = Texture.noise(this.gl, units.noise, LENS.noiseSeed);
    this.shore = new Texture(this.gl, units.night).fill(NightShore.painted());
  }

  settle() {
    const programs = Object.values(this.programs);
    if (!programs.every((program) => program.isDone(this.canvas.parallel))) return false;
    programs.forEach((program) => program.check());
    return true;
  }

  render(beat) {
    const { canvas, programs, noise, shore } = this;
    const pose = DeepClock.pose(beat);
    const { eye, face, side, top } = new DeepView(pose, canvas.size);
    noise.bind();
    shore.bind();
    canvas.begin();
    programs.deep.use({
      ...eye.uniforms, uNoise: { unit: units.noise }, uShore: { unit: units.night }, uTime: beat, uSteps: this.level.steps, uSize: DEEP.size, uFlakes: DEEP.flakes,
      uWide: [DEEP.shore.wide, DEEP.shore.tall], uHeadAt: pose.head, uFace: face, uSide: side, uTop: top, uClosed: DEEP.closed,
      uEyes: pose.eyes, uPupil: pose.pupil, uWave: pose.wave, uBreath: pose.breath,
    });
    canvas.cover();
    canvas.finish(programs, { ...DEEP.lens, uFade: pose.veil });
    return canvas.element;
  }

  free() {
    this.noise?.free();
    this.shore?.free();
    Object.values(this.programs).forEach((program) => program.free());
    this.canvas.drop();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext?.();
  }
}
