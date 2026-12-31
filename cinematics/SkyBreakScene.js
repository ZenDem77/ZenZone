import { CONFIG } from '../data/config.js';
import { ZEN_FACES } from '../data/zenFaces.js';
import { SKY, SKY_SCENE } from '../data/zenSky.js';
import { ZEN_COLORS } from '../data/zenSkills.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { OpenSky } from '../render/zen/OpenSky.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';
import { RescueScene } from './RescueScene.js';
import { Shatter } from './worldEnd/Shatter.js';
import { STORY_SCENE } from '../data/storyScenes.js';

const { cut: CUT, cracks: CRACKS, fall: FALL, burst: BURST, cells: CELLS, sky: HEAVENS } = SKY_SCENE;

export class SkyBreakScene extends RescueScene {
  constructor(world) {
    super(world, { release: () => {} }, SKY_SCENE);
    const { boss } = world;
    this.boss = boss;
    this.near = { x: boss.x, y: boss.y, zoom: world.camera.restZoom * SKY_SCENE.zoom };
    this.pieces = this.breakScreen();
    this.picture = null;
    this.cues = [
      [0, () => this.look(ZEN_FACES.calling)],
      ...SKY_SCENE.sounds.map(({ at, sound }) => [at, () => world.sound(sound)]),
      [CUT.at, () => this.look(ZEN_FACES.empty.windup.normal)],
      [CUT.at, () => world.camera.shake(SKY_SCENE.cutShake)],
      [BURST.at, () => this.burst()],
      [BURST.at, () => world.openSky()],
    ].sort(([one], [other]) => one - other);
  }

  look(face) {
    this.boss.spent = face;
    this.boss.expression.snap(this.world.player);
  }

  breakScreen() {
    const { width, height } = CONFIG.canvas;
    const { seed, across, down, jitter } = CELLS;
    const random = new SeededRandom(seed);
    const sites = Array.from({ length: across * down }, (_, index) => ({
      x: ((index % across) + 0.5 + random.range(-jitter, jitter)) * (width / across),
      y: (Math.floor(index / across) + 0.5 + random.range(-jitter, jitter)) * (height / down),
    }));
    return Shatter.cells([{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }], sites).map(({ points }) => {
      const middle = Shatter.center(points);
      const angle = Math.atan2(middle.y - height / 2, middle.x - width / 2);
      return { points, middle, angle, far: Math.hypot(middle.x - width / 2, middle.y - height / 2) / Math.hypot(width / 2, height / 2), spin: random.range(-FALL.spin, FALL.spin), late: random.range(0, FALL.late) };
    });
  }

  skip() {
    if (this.time >= STORY_SCENE.skipAfter) this.time = this.duration;
  }

  finish() {
    this.world.openSky();
    this.boss.spent = null;
    this.boss.expression.snap(this.world.player);
  }

  get slash() {
    const { x, y } = this.world.camera.worldToScreen(this.boss);
    const { width } = CONFIG.canvas;
    const middle = y - CUT.lift;
    return { from: { x: 0, y: middle - CUT.slope * x }, to: { x: width, y: middle + CUT.slope * (width - x) } };
  }

  renderPicture(ctx) {
    if (this.broken < 0) this.renderCracking(ctx);
    else this.renderFalling(ctx);
  }

  renderCracking(ctx) {
    const { width, height } = CONFIG.canvas;
    ctx.save();
    ctx.globalAlpha *= SKY_SCENE.dim.opacity * this.shown;
    ctx.fillStyle = SKY_SCENE.dim.color;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    this.renderFighters(ctx);
    this.renderCracks(ctx);
    this.renderCut(ctx);
    if (this.time >= BURST.at - SKY_SCENE.capture) this.capture(ctx);
  }

  renderCut(ctx) {
    const share = Easing.out(this.span(CUT.at, CUT.time));
    if (share <= 0) return;
    const { from, to } = this.slash;
    ctx.save();
    ctx.lineCap = 'round';
    for (const [color, wide] of [[ZEN_COLORS.edge, CUT.width * 2.6], ['#ffffff', CUT.width]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderCracks(ctx) {
    const grown = this.span(CRACKS.from, CRACKS.time) * 1.25;
    if (grown <= 0) return;
    const { from, to } = this.slash;
    const { height } = CONFIG.canvas;
    const lineAt = (x) => from.y + ((to.y - from.y) * x) / (to.x - from.x);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    this.pieces.filter(({ middle }) => Math.abs(middle.y - lineAt(middle.x)) < grown * height).forEach(({ points }) => Shatter.trace(ctx, points));
    for (const [color, wide] of [[ZEN_COLORS.ink, CRACKS.ink], [ZEN_COLORS.pale, CRACKS.line]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.stroke();
    }
    ctx.restore();
  }

  capture({ canvas }) {
    this.picture ??= Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
    this.picture.getContext('2d').drawImage(canvas, 0, 0);
  }

  renderFalling(ctx) {
    const veil = 1 - Easing.inOut(this.span(BURST.at + HEAVENS.clear, HEAVENS.clearTime));
    if (veil > 0) {
      ctx.save();
      ctx.globalAlpha *= veil;
      ctx.drawImage(this.heavens(), 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
      const { x, y } = this.world.camera.worldToScreen(this.boss);
      GlowDisc.render(ctx, x, y, HEAVENS.glow, ZEN_COLORS.glow, 0.5);
      this.renderFighters(ctx);
      ctx.restore();
    }
    this.pieces.forEach((piece) => this.renderPiece(ctx, piece));
  }

  heavens() {
    if (!this.night) {
      const { width, height } = CONFIG.canvas;
      this.night = Object.assign(document.createElement('canvas'), { width, height });
      OpenSky.heavens(this.night.getContext('2d'), this.night, new SeededRandom(SKY.seed + 2), HEAVENS.stars);
    }
    return this.night;
  }

  renderPiece(ctx, { points, middle, angle, far, spin, late }) {
    const share = Easing.clamp01((this.broken - late * (1 - far)) / FALL.time);
    if (share >= 1) return;
    const { width, height } = CONFIG.canvas;
    const size = 1 - FALL.shrink * Easing.inOut(share);
    ctx.save();
    ctx.globalAlpha *= 1 - share ** 3;
    ctx.translate(middle.x + Math.cos(angle) * FALL.apart * share, middle.y + Math.sin(angle) * FALL.apart * share + FALL.drop * share ** 2);
    ctx.rotate(spin * share);
    ctx.scale(size, size);
    ctx.translate(-middle.x, -middle.y);
    ctx.beginPath();
    Shatter.trace(ctx, points);
    ctx.save();
    ctx.clip();
    if (this.picture) ctx.drawImage(this.picture, 0, 0, width, height);
    else {
      ctx.fillStyle = FALL.plain;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
    ctx.strokeStyle = ZEN_COLORS.pale;
    ctx.lineWidth = FALL.edge;
    ctx.stroke();
    ctx.restore();
  }

  renderFighters(ctx) {
    const { camera, player, game } = this.world;
    ctx.save();
    camera.apply(ctx);
    this.boss.render(ctx, game.clock);
    player.render(ctx, game.clock);
    ctx.restore();
  }

  renderScreen(ctx) {
    super.renderScreen(ctx);
    if (this.shown > 0.5) CinematicOverlay.renderSkipHint(ctx, CONFIG.bossIntro.skip, SKY_SCENE.bars.height);
  }
}
