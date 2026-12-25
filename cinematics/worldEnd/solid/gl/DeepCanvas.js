import { LENS } from '../../../../data/worldEnd/lens.js';
import { Canvas3D } from './Canvas3D.js';

const { units, rays: RAYS, streak: STREAK } = LENS;

export class DeepCanvas extends Canvas3D {
  constructor() {
    super({ ...LENS.context, alpha: true, premultipliedAlpha: true });
  }

  resize(size, rich = true) {
    super.resize(size);
    this.rich = rich;
    const { width, height } = this;
    const pair = (share) => [0, 1].map(() => this.target(Math.ceil(width / share), Math.ceil(height / share)));
    this.pages = pair(1);
    this.air = rich ? pair(2) : [];
    this.rays = rich ? pair(RAYS.share) : [];
    this.streak = rich ? pair(STREAK.share) : [];
    this.blank = this.target(1, 1);
    this.deepen();
  }

  deepen() {
    const { gl, held, scene, width, height } = this;
    this.depth = gl.createTexture();
    held.textures.push(this.depth);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, width, height);
    [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([name, value]) => gl.texParameteri(gl.TEXTURE_2D, name, value));
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    this.verify();
  }

  begin(glass = false) {
    const { gl } = this;
    super.begin();
    if (!glass) return;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  resolve() {
    const { gl, width, height } = this;
    super.resolve();
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    this.show(this.depth, units.depth);
  }

  layered(draw) {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw();
    gl.disable(gl.BLEND);
  }

  glowing(draw) {
    const { gl } = this;
    gl.colorMask(true, true, true, false);
    super.glowing(draw);
    gl.colorMask(true, true, true, true);
  }

  sweep(program, target, settings) {
    this.into(target);
    program.use(settings);
    this.cover();
  }

  pageAfter(picture) {
    return this.pages.find((page) => page !== picture);
  }

  copy(from, to) {
    const { gl } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.frame);
    gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }

  breathe(picture, { air: program, soften, blend }, settings) {
    const [first, second] = this.air;
    const page = this.pageAfter(picture);
    this.sweep(program, first, settings);
    [[first, second, [1 / first.width, 0]], [second, first, [0, 1 / first.height]]].forEach(([from, to, along]) => {
      this.show(from.texture, units.air);
      this.sweep(soften, to, { uClip: settings.uClip, uAlong: along });
    });
    this.show(first.texture, units.air);
    this.show(picture.texture);
    this.sweep(blend, page, { uClip: settings.uClip });
    return page;
  }

  settle(picture, puffs) {
    const page = picture === this.scene ? this.pages[0] : picture;
    if (page !== picture) this.copy(picture, page);
    this.blended = page;
    puffs();
    return page;
  }

  pass(picture, program, settings) {
    const page = this.pageAfter(picture);
    this.show(picture.texture);
    this.sweep(program, page, settings);
    return page;
  }

  shine(program, { source, reach, power, cut = RAYS.cut, fade = RAYS.fade }) {
    const [first, second] = this.rays;
    this.show(this.chain[RAYS.from].texture);
    this.sweep(program, first, { uSource: source, uRaySet: [reach, cut, fade] });
    this.show(first.texture);
    this.sweep(program, second, { uSource: source, uRaySet: [reach / RAYS.taps, 0, 1] });
    this.show(second.texture, units.rays);
    return power;
  }

  stretch(program) {
    const [first, second] = this.streak;
    const { from, near, far } = STREAK;
    this.show(this.chain[from].texture);
    this.sweep(program, first, { uAlong: [near / first.width, 0], uCut: STREAK.cut });
    this.show(first.texture);
    this.sweep(program, second, { uAlong: [far / first.width, 0], uCut: 0 });
    this.show(second.texture, units.streak);
  }

  finish(programs, lens, { clip, air = null, puffs = null, motion = null, focus = null, rays = null } = {}) {
    const { rich, chain, blank } = this;
    this.resolve();
    let picture = this.scene;
    if (rich && air) picture = this.breathe(picture, programs, { ...air, uClip: clip });
    if (puffs) picture = this.settle(picture, puffs);
    if (rich && motion) picture = this.pass(picture, programs.motion, { ...motion, uClip: clip });
    if (rich && focus) picture = this.pass(picture, programs.focus, { uClip: clip, uFocus: focus });
    this.gather(picture, programs);
    [units.rays, units.streak].forEach((unit) => this.show(blank.texture, unit));
    const uRayPower = rich && rays ? this.shine(programs.rays, rays) : 0;
    if (rich && lens.uStreakPower > 0) this.stretch(programs.streaked);
    this.spread(programs);
    this.show(picture.texture);
    this.show(chain[0].texture, 1);
    this.sweep(programs.lens, null, { uRayPower, ...lens });
  }
}
