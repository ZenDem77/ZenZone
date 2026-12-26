import { SOLID_MORNING } from '../../../../data/morning/solid.js';
import { MOONLESS_LOOK } from '../../../../data/ultimates/moonlessLook.js';
import { LENS } from '../../../../data/worldEnd/lens.js';
import { MorningCanvas } from '../../../morning/solid/MorningCanvas.js';

const { depth: DEPTH } = SOLID_MORNING.units;
const { rays: RAYS, streak: STREAK } = LENS;
const { units, mirror, wound } = MOONLESS_LOOK;

export class MoonCanvas extends MorningCanvas {
  constructor() {
    super({ ...LENS.context, alpha: true, premultipliedAlpha: true });
  }

  print(program) {
    const { gl } = this;
    this.resolve();
    gl.disable(gl.BLEND);
    this.show(this.scene.texture);
    this.sweep(program, null, { uTexture: { unit: 0 } });
  }

  resize(size) {
    super.resize(size);
    const { width, height } = this;
    const pair = (share) => [0, 1].map(() => this.target(Math.ceil(width / share), Math.ceil(height / share)));
    this.moved = this.target(width, height);
    this.rays = pair(RAYS.share);
    this.streak = pair(STREAK.share);
    this.blank = this.target(1, 1);
    this.wound = this.target(wound, wound);
    this.carved = null;
    this.mirror = this.room(Math.ceil(width * mirror.share), Math.ceil(height * mirror.share));
  }

  room(width, height) {
    const { gl, held } = this;
    const target = this.target(width, height);
    const buffer = gl.createRenderbuffer();
    held.buffers.push(buffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, buffer);
    this.verify();
    return target;
  }

  carve(program, settings, { play, share }) {
    const { gl, carved } = this;
    if (carved?.play !== play || carved.share !== share) {
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      this.sweep(program, this.wound, settings);
      this.carved = { play, share };
    }
    this.show(this.wound.texture, units.wound);
  }

  reflect(draw) {
    const { gl } = this;
    this.into(this.mirror);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.frontFace(gl.CW);
    draw();
    gl.frontFace(gl.CCW);
    this.show(this.mirror.texture, units.mirror);
  }

  shine(program, { source, reach }) {
    const [first, second] = this.rays;
    this.show(this.chain[RAYS.from].texture);
    this.sweep(program, first, { uTexture: { unit: 0 }, uSource: source, uRaySet: [reach, RAYS.cut, RAYS.fade] });
    this.show(first.texture);
    this.sweep(program, second, { uSource: source, uRaySet: [reach / RAYS.taps, 0, 1] });
    this.show(second.texture, units.rays);
  }

  stretch(program) {
    const [first, second] = this.streak;
    const { from, near, far, cut } = STREAK;
    this.show(this.chain[from].texture);
    this.sweep(program, first, { uTexture: { unit: 0 }, uAlong: [near / first.width, 0], uCut: cut });
    this.show(first.texture);
    this.sweep(program, second, { uAlong: [far / first.width, 0], uCut: 0 });
    this.show(second.texture, units.streak);
  }

  stir(picture, programs, motion, depth) {
    if (!motion) return picture;
    this.show(picture.texture);
    this.sweep(programs.motion, this.moved, { ...depth, ...motion, uTexture: { unit: 0 } });
    return this.moved;
  }

  finish(programs, settings) {
    if (!settings.lines && !settings.motion) {
      [units.rays, units.streak].forEach((unit) => this.show(this.blank.texture, unit));
      super.finish(programs, settings);
      return;
    }
    const { clip, air, focus, grade, puffs, motion, lines } = settings;
    const depth = { uDepth: { unit: DEPTH }, uClip: clip };
    this.resolve();
    const blended = this.breathe(programs, air, depth);
    puffs(depth);
    const picture = this.sharpen(this.stir(blended, programs, motion, depth), programs, focus, depth);
    this.gather(picture, programs);
    [units.rays, units.streak].forEach((unit) => this.show(this.blank.texture, unit));
    if (lines?.source) this.shine(programs.rays, lines);
    if (lines) this.stretch(programs.streaked);
    this.spread(programs);
    this.show(picture.texture);
    this.show(this.chain[0].texture, 1);
    this.sweep(programs.grade, null, { ...depth, ...grade, uTexture: { unit: 0 }, uGlow: { unit: 1 }, uRays: { unit: units.rays }, uStreak: { unit: units.streak } });
  }
}
