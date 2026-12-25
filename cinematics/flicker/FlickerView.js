import { CONFIG } from '../../data/config.js';
import { FLICKER_SCENE } from '../../data/katana/flicker.js';
import { FLICKER_VIEW, flickerScript } from '../../data/katana/flickerSolid.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { Vec } from '../worldEnd/solid/gl/Vec.js';
import { Track } from '../worldEnd/Track.js';
import { BrushStroke } from './BrushStroke.js';
import { FlickerPlay } from './FlickerPlay.js';
import { InkWorld } from './InkWorld.js';
import { NightCast } from './NightCast.js';

const { fade: FADE, page: PAGE } = FLICKER_VIEW;
const { ink: INK, art: ART } = FLICKER_SCENE;
const { width: WIDTH, height: HEIGHT } = CONFIG.canvas;

export class FlickerView {
  static sheets = {};

  static sheet(name, sharpness) {
    const [width, height] = [Math.round(WIDTH * sharpness), Math.round(HEIGHT * sharpness)];
    if (FlickerView.sheets[name]?.width !== width) FlickerView.sheets[name] = InkWorld.sheet(width, height);
    return FlickerView.sheets[name];
  }

  static rehearse(ink, time, sharpness) {
    const ctx = FlickerView.sheet('page', sharpness).getContext('2d');
    ctx.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    FlickerView.layBack(FlickerView.sheet('back', 1).getContext('2d'), ink, time);
    FlickerView.stack(ctx, FlickerView.sheet('back', 1), ink, ink.marks, time);
  }

  static open(scene) {
    const { state, skill, path, beats, ink } = scene;
    const { ultimates } = state.game;
    const { stage } = skill.settings.scene;
    const trial = { settings: stage, origin: path.from, center: path.to, angle: path.angle, targets: path.targets, path, beats, strokes: ink.strokes, lane: ink.lane, copies: ink.copies };
    const picture = ultimates.begin(state, trial, { play: FlickerPlay, script: flickerScript(beats) });
    return picture ? new FlickerView(scene, picture, ultimates.sharpness) : null;
  }

  constructor(scene, picture, sharpness) {
    this.scene = scene;
    this.picture = picture;
    this.sharpness = sharpness;
    this.page = FlickerView.sheet('page', sharpness);
    this.back = FlickerView.sheet('back', 1);
    this.strokes = null;
    this.paintedAt = -Infinity;
    const blank = InkWorld.sheet(8, 8);
    const ctx = blank.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 8, 8);
    picture.textures.marks.fill(blank);
    scene.ink.ready();
  }

  get time() {
    return this.scene.time;
  }

  get opacity() {
    const { click } = this.scene.beats;
    return Track.smooth(this.time, ...FADE.in) * (1 - Track.smooth(this.time, click - FADE.before, click));
  }

  get covers() {
    return this.opacity >= 1;
  }

  get inked() {
    return this.time >= this.scene.beats.cut && this.time < this.scene.beats.drain;
  }

  render(ctx) {
    const { opacity, scene, time } = this;
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    if (this.inked) {
      if (time - this.paintedAt >= PAGE.hold - CONFIG.loop.timeEpsilon) this.paintPage(time);
      const { x, y } = scene.ink.jolt(time);
      const room = INK.jolt.size * 2.2;
      ctx.drawImage(this.page, x - room, y - (room * HEIGHT) / WIDTH, WIDTH + room * 2, HEIGHT + (room * 2 * HEIGHT) / WIDTH);
    } else {
      ctx.drawImage(this.picture.render(time, scene.shown), 0, 0, WIDTH, HEIGHT);
      this.shade(ctx);
    }
    ctx.restore();
  }

  shade(ctx) {
    const { scene: { beats, night }, time } = this;
    const plain = time < beats.cut ? 0 : this.picture.plain(time);
    if (plain <= 0) return;
    const { silence, gray } = ART.dim;
    const view = { left: 0, top: 0, right: WIDTH, bottom: HEIGHT };
    NightCast.shade(ctx, view, '#808080', gray * plain, 'saturation');
    NightCast.shade(ctx, view, night.colors.night, silence * plain);
  }

  paintPage(time) {
    const { picture, scene, sharpness, back } = this;
    this.paintedAt = time;
    const { ink } = scene;
    const ctx = this.page.getContext('2d');
    ctx.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(picture.render(time, scene.shown, { ink: picture.play.ink(time) }), 0, 0, WIDTH, HEIGHT);
    this.strokes ??= this.planStrokes();
    FlickerView.layBack(back.getContext('2d'), ink, time);
    FlickerView.stack(ctx, back, ink, this.strokes, time);
  }

  static stack(ctx, back, ink, strokes, time) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(back, 0, 0, WIDTH, HEIGHT);
    ctx.globalCompositeOperation = 'source-over';
    const { calm, old } = INK.stroke;
    strokes.forEach((stroke) => {
      const age = Easing.clamp01((time - stroke.at - INK.stroke.draw) / calm);
      const dry = stroke !== strokes.at(-1) && age > 0;
      ctx.globalAlpha = dry ? 1 - (1 - old) * age : 1;
      ctx.globalCompositeOperation = dry && ink.tone === 'pale' ? 'multiply' : 'source-over';
      stroke.render(ctx, time, dry ? { ...ink.colors, stroke: ink.colors.rim, rim: ink.colors.shade } : ink.colors);
    });
    ctx.globalAlpha = 1;
  }

  static layBack(ctx, ink, time) {
    const { moon, horizon, wash } = PAGE;
    ctx.globalAlpha = 1;
    ctx.drawImage(ink.paper, 0, 0, WIDTH, HEIGHT);
    ctx.save();
    ctx.translate(WIDTH * (moon.x - 0.5), HEIGHT * (moon.y - 0.5));
    ink.renderMoon(ctx, time);
    ctx.restore();
    const line = HEIGHT * (0.5 + horizon);
    const fill = ctx.createLinearGradient(0, line - HEIGHT * 0.2, 0, HEIGHT);
    [[0, '00'], [0.5, 'cc'], [1, 'ff']].forEach(([at, dense]) => fill.addColorStop(at, `${ink.colors.shade}${dense}`));
    ctx.globalAlpha = wash;
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
  }

  planStrokes() {
    const { play, eye } = this.picture;
    const random = new SeededRandom(ART.seed + 41);
    const planned = play.cuts.map((cut) => this.planStroke(eye, cut, INK.stroke, random));
    return [...planned, this.planStroke(eye, { ...play.sweep, wide: PAGE.lane }, INK.lane, random)];
  }

  planStroke(eye, { at, heart, half, wide = 1 }, settings, random) {
    const [from, to] = [-1, 1].map((side) => {
      const spots = [1, 0.8, 0.6, 0.4, 0.2, 0].map((share) => eye.project(Vec.add(heart, half, side * share)));
      return spots.find(({ depth }) => depth > 2.5) ?? spots.at(-1);
    });
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const turned = dx < 0 ? Math.PI : 0;
    return new BrushStroke({
      x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, way: Math.atan2(dy, dx) + turned, half: Math.hypot(dx, dy) / 2, bow: settings.bow * (heart[0] > 0 ? 0.6 : -0.6), at,
    }, { ...settings, width: settings.width * PAGE.width * wide }, random);
  }
}
