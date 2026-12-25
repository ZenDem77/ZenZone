import { CONFIG } from '../../data/config.js';
import { FLICKER_SCENE } from '../../data/katana/flicker.js';
import { KatanaArt } from '../../effects/katana/KatanaArt.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { CutIn } from '../casts/CutIn.js';
import { Easing } from '../Easing.js';
import { FlickerView } from './FlickerView.js';
import { InkWorld } from './InkWorld.js';
import { NightCast } from './NightCast.js';

const { shares: SHARES, camera: CAMERA, cues: CUES } = FLICKER_SCENE;

export class FlickerScene {
  constructor(state, skill, { banner = true } = {}) {
    const { camera } = state;
    this.state = state;
    this.skill = skill;
    this.player = skill.player;
    this.kind = skill.again ? 'quick' : 'full';
    this.length = FLICKER_SCENE[this.kind];
    this.beats = FlickerScene.beats(this.length);
    this.duration = this.beats.end;
    this.path = skill.plan(state);
    this.time = 0;
    this.finished = false;
    this.crossed = false;
    this.landed = false;
    this.size = { width: camera.viewWidth, height: camera.viewHeight };
    this.zoom = camera.baseZoom;
    this.from = { x: camera.viewX + camera.viewWidth / 2, y: camera.viewY + camera.viewHeight / 2 };
    const parts = { player: this.player, path: this.path, beats: this.beats, length: this.length, size: this.size, grassy: state.map.grade !== FLICKER_SCENE.ink.ground.bare };
    this.night = new NightCast(parts);
    this.ink = new InkWorld(parts);
    this.cutIn = banner && this.length.banner ? new CutIn(skill) : null;
    this.events = this.timeline();
    this.view = FLICKER_SCENE.solid && this.length.solid && state.game?.ultimates ? FlickerView.open(this) : null;
    this.player.body.stage(this.length.action);
    this.bannerDrop = this.cutIn && !this.view && this.path.along.y < -FLICKER_SCENE.banner.steep ? FLICKER_SCENE.banner.drop : 0;
    this.applyCamera();
  }

  static beats({ cast, slow, cut, silence, click }) {
    const cutAt = cast + slow;
    const silenceAt = cutAt + cut;
    return { cast: 0, slow: cast, cut: cutAt, silence: silenceAt, click: silenceAt + click, end: silenceAt + silence, last: cutAt + cut * SHARES.last, drain: cutAt + cut * SHARES.drain, dry: silenceAt + silence * SHARES.dry };
  }

  timeline() {
    const { beats, ink, kind } = this;
    const heard = ({ on, after = 0, name, pitch = 1 }) => ({ at: beats[on] + after, run: () => this.sound(name, { pitch }) });
    const { cut, home } = CUES;
    const wide = this.size.width;
    return [
      ...CUES[kind].map(heard),
      ...ink.strokes.map((stroke, index) => ({ at: stroke.at, run: () => {
        this.sound(cut.name, { pitch: cut.pitches[index % cut.pitches.length], side: Math.max(-0.8, Math.min(0.8, ((stroke.x - (this.path.from.x + this.path.to.x) / 2) / wide) * 3 + (index % 2 ? 0.25 : -0.25))) });
        this.state.camera.shake(FLICKER_SCENE.shake.cut);
      } })),
      { at: beats.cut, run: () => this.cross() },
      { at: beats.last, run: () => this.arrive() },
      { at: Math.max(beats.last, beats.click - home.before), run: () => this.sound(home.name) },
      { at: beats.click, run: () => this.land() },
    ].sort((a, b) => a.at - b.at);
  }

  sound(name, options) {
    this.state.sound(name, options);
  }

  cross() {
    this.crossed = true;
    this.skill.cross(this.path, this.clock);
  }

  arrive() {
    const { player, path } = this;
    player.body.arrive('flickerHome', path.angle);
    this.sound(CUES.last);
    this.state.camera.shake(FLICKER_SCENE.shake.last);
  }

  land() {
    this.landed = true;
    this.sound(CUES.open);
    KatanaArt.flickerOpen(this.path, this.ink.marks, this.state);
    this.skill.finish(this.path, this.clock, this.state);
  }

  get clock() {
    return this.state.game.clock ?? this.state.clock;
  }

  get slowed() {
    return this.time >= this.beats.slow && this.time < this.beats.cut;
  }

  get pace() {
    return this.slowed ? FLICKER_SCENE.creep / (this.beats.cut - this.beats.slow) : 1;
  }

  get bodyPace() {
    if (this.time < this.beats.last || this.time >= this.beats.click) return this.pace;
    return FLICKER_SCENE.home / (this.beats.click - this.beats.last);
  }

  get creep() {
    const { slow, cut } = this.beats;
    return this.time < cut ? FLICKER_SCENE.creep * Easing.clamp01((this.time - slow) / (cut - slow)) : 0;
  }

  get stagesPlayer() {
    return true;
  }

  get keepsInput() {
    return this.time >= this.duration - FLICKER_SCENE.keep;
  }

  get isSolid() {
    if (this.view?.picture.lost) this.fallBack(new Error('The graphics card dropped the 3D scene'));
    return this.view !== null;
  }

  fallBack(error) {
    console.warn(error);
    this.view = null;
    this.state.game.ultimates.fail(error);
    this.state.game.sharpen(1);
  }

  renderSolid(ctx) {
    if (!this.isSolid) return false;
    try {
      this.view.render(ctx);
      return true;
    } catch (error) {
      this.fallBack(error);
      return false;
    }
  }

  get covers() {
    if (this.isSolid) return this.view.covers;
    return this.inked;
  }

  get inked() {
    return this.time >= this.beats.cut && this.time < this.beats.drain;
  }

  get draining() {
    return this.time >= this.beats.drain && this.time < this.beats.dry;
  }

  update(realDt) {
    this.night.advance(realDt * this.pace);
    this.time += realDt;
    while (this.events.length > 0 && this.time >= this.events[0].at) this.events.shift().run();
    this.applyCamera();
    if (this.isSolid) this.state.game.sharpen(this.covers ? this.view.sharpness : 1);
    if (this.time >= this.duration - CONFIG.loop.timeEpsilon) this.finished = true;
  }

  restSpot() {
    const { state } = this;
    const { camera, map } = state;
    if (!state.cameraTarget) return this.from;
    const target = state.cameraTarget();
    const margin = CONFIG.mapVisuals.cameraEdgeMargin;
    const middle = (value, size, view) => camera.clampAxis(value - view / 2, size, view, margin) + view / 2;
    return { x: middle(target.x, map.width, camera.viewWidth), y: middle(target.y, map.height, camera.viewHeight) };
  }

  static mix(a, b, share) {
    return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, zoom: a.zoom + (b.zoom - a.zoom) * share };
  }

  framing() {
    const { time, beats, path, player, from, zoom, size } = this;
    const { lead, ...close } = CAMERA[this.kind];
    const small = Math.min(1, (size.width / CONFIG.canvas.width) * CAMERA.small);
    const [cast, slow] = [close.cast * small, close.slow * small];
    const { along, distance } = path;
    const rest = { ...from, zoom: 1 };
    const [aside, up] = lead;
    const near = { x: path.from.x + along.x * aside * 0.4, y: path.from.y + along.y * up * 0.4, zoom: Math.max(1, cast / zoom) };
    if (time < beats.slow) return FlickerScene.mix(rest, near, Easing.inOut(time / beats.slow));
    const pushed = { x: path.from.x + along.x * aside, y: path.from.y + along.y * up, zoom: Math.max(1, slow / zoom) };
    if (time < beats.cut) return FlickerScene.mix(near, pushed, Easing.out((time - beats.slow) / (beats.cut - beats.slow)));
    const { most, least, room, snap, from: late, drift, push } = CAMERA.lane;
    const wide = Math.abs(along.x) * distance + room * 2;
    const tall = Math.abs(along.y) * distance + room * 1.15;
    const fit = Math.min(most, Math.max(least * 0.8, Math.min(size.width / wide, size.height / tall) / zoom));
    const share = (time - beats.cut) / (beats.silence - beats.cut);
    const at = (distance / 2) + drift * (share * 2 - 1);
    const lane = { x: path.from.x + along.x * at, y: path.from.y + along.y * at, zoom: fit * (1 + (push - 1) * share) };
    const landed = FlickerScene.mix(pushed, lane, Easing.out(Easing.clamp01((time - beats.cut) / snap)));
    const settle = beats.cut + (beats.silence - beats.cut) * late;
    if (time < settle || !player) return landed;
    return FlickerScene.mix(landed, { ...this.restSpot(), zoom: 1 }, Easing.inOut(Easing.clamp01((time - settle) / (beats.end - settle))));
  }

  applyCamera() {
    const { x, y, zoom } = this.framing();
    this.shown = { x, y, zoom: zoom * this.zoom };
    this.state.camera.frame(x, y, this.shown.zoom);
  }

  hudAlpha() {
    if (!this.length.hidesHud) return 1;
    const { out, back } = FLICKER_SCENE.hud;
    if (this.time < this.beats.click) return 1 - Easing.clamp01(this.time / out);
    return Easing.clamp01((this.time - this.beats.click) / back);
  }

  playerLift() {
    return 0;
  }

  hidesPlayer() {
    return this.crossed && this.time < this.beats.last;
  }

  get world() {
    const { state, clock } = this;
    return { camera: state.camera, enemies: state.nearEnemies?.() ?? state.enemies, clock: clock + this.creep };
  }

  renderUnder(ctx) {
    const { time, beats, night } = this;
    if (time < beats.cut) {
      night.renderUnder(ctx, time, this.state.camera.visibleBounds());
      return;
    }
    const { silence, gray } = FLICKER_SCENE.art.dim;
    const view = this.state.camera.visibleBounds();
    const left = 1 - Easing.inOut(Easing.clamp01((time - beats.click) / (beats.end - beats.click)));
    NightCast.shade(ctx, view, '#808080', gray * left, 'saturation');
    NightCast.shade(ctx, view, night.colors.night, silence * left);
  }

  renderOver(ctx) {
    const { time, beats, night, ink } = this;
    if (time < beats.cut) night.renderOver(ctx, time, this.clock);
    else if (time < beats.click) night.renderCuts(ctx, ink.marks, time, beats.last);
  }

  renderCover(ctx) {
    if (this.view) {
      this.renderScreen(ctx);
      return;
    }
    this.ink.render(ctx, this.time, this.world);
    this.renderBars(ctx);
  }

  renderScreen(ctx) {
    const { time, beats, night, ink, cutIn } = this;
    if (!this.renderSolid(ctx) && this.inked) ink.render(ctx, time, this.world);
    if (time < beats.cut) night.renderBleed(ctx, time);
    if (this.draining) ink.renderDrain(ctx, time, (time - beats.drain) / (beats.dry - beats.drain), this.world, this.view?.page ?? null);
    this.renderBars(ctx);
    if (!cutIn) return;
    const { enter, leaveAt, leave } = cutIn.settings;
    ctx.save();
    ctx.translate(0, this.bannerDrop);
    cutIn.render(ctx, time, Easing.clamp01(time / enter), Easing.clamp01((time - leaveAt) / leave));
    ctx.restore();
  }

  renderBars(ctx) {
    if (!this.cutIn) return;
    const { time, beats } = this;
    const amount = Easing.out(Easing.clamp01((time - beats.slow) / 0.16)) * (1 - Easing.inOut(Easing.clamp01((time - beats.click) / (beats.end - beats.click))));
    CinematicOverlay.renderBars(ctx, FLICKER_SCENE.bars, amount);
  }
}
