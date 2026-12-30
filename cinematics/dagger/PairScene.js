import { CONFIG } from '../../data/config.js';
import { DAGGER_SCENES } from '../../data/dagger/scenes.js';
import { DaggerPose } from '../../entities/dagger/DaggerPose.js';
import { Comfort } from '../../systems/Comfort.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { SceneCamera } from '../SceneCamera.js';
import { Track } from '../worldEnd/Track.js';
import { PairView } from './PairView.js';

export class PairScene {
  constructor(state, ultimate, beats, cues) {
    Object.assign(this, { state, ultimate, beats, player: ultimate.player, time: 0, finished: false, landed: false, view: null });
    const { restZoom } = state.camera;
    this.from = { ...SceneCamera.center(state.camera), zoom: restZoom };
    this.home = { ...state.cameraTarget(), zoom: restZoom };
    this.facing = this.player.body.facing;
    this.events = [
      ...cues.map(({ at, sound }) => ({ at, action: () => this.hear(sound) })),
      { at: beats.land, action: () => this.strike() },
      ...this.extras(),
    ].sort((a, b) => a.at - b.at);
  }

  extras() {
    return [];
  }

  get jump() {
    return null;
  }

  get score() {
    return this.ultimate.settings.solid.score ?? null;
  }

  static leap(time, jump) {
    if (!jump) return time;
    const [from, to] = jump;
    return time >= from && time < to ? to + time - from : time;
  }

  begin({ solid = true } = {}) {
    this.act();
    this.follow();
    if (solid) this.view = PairView.open(this);
  }

  follow() {
    this.shown = SceneCamera.frame(this.state, this.framing());
  }

  hear(sound, options) {
    if (!this.view?.sound) this.state.sound(sound, options);
  }

  get duration() {
    return this.beats.end;
  }

  get keepsInput() {
    return this.time >= this.duration - DAGGER_SCENES.keeps;
  }

  get isSolid() {
    if (this.view?.picture.lost) this.fallBack(new Error('The graphics card dropped the 3D ultimate'));
    return this.view !== null;
  }

  get covers() {
    return this.isSolid && this.view.covers;
  }

  fallBack(error) {
    const { game } = this.state;
    console.warn(error);
    this.view.silence();
    this.view = null;
    game.ultimates.fail(error);
    game.sharpen(1);
  }

  attempt(draw) {
    if (!this.isSolid) return false;
    try {
      draw(this.view);
      return true;
    } catch (error) {
      this.fallBack(error);
      return false;
    }
  }

  share([from, to]) {
    return Easing.clamp01((this.time - from) / (to - from));
  }

  since(at) {
    return this.time - at;
  }

  pose(id, open, look = 0) {
    this.player.body.act({ pose: DaggerPose.at(id, this.time), facing: this.facing, open, look });
  }

  update(realDt) {
    this.time = this.isSolid ? this.view.advance(realDt) : PairScene.leap(this.time + realDt, this.jump);
    while (this.events.length > 0 && this.time >= this.events[0].at) this.events.shift().action();
    this.pass(realDt);
    this.act();
    this.follow();
    if (this.isSolid) this.state.game.sharpen(this.covers ? this.state.game.ultimates.sharpness : 1);
    if (this.time >= this.duration) this.finished = true;
  }

  pass() {}

  strike() {
    const { shake, kick = CONFIG.ultimate.kick } = this.look;
    this.land();
    this.flashAt(this.beats.land);
    this.state.camera.shake(shake);
    this.state.camera.zoomPunch(kick);
  }

  land() {
    if (this.landed) return;
    this.landed = true;
    this.ultimate.land(this.state.game.clock, this.state);
  }

  leave() {
    if (!this.finished) this.view?.silence();
    this.land();
    this.close();
    this.player.body.act(null);
  }

  close() {}

  flashAt(at) {
    this.flashed = { ...this.look.flash, at };
  }

  flash() {
    if (!this.flashed) return 0;
    const { opacity, time, at } = this.flashed;
    return Comfort.flash(opacity) * Easing.clamp01(1 - this.since(at) / time) ** 1.5;
  }

  hudAlpha() {
    return Track.smooth(this.time, this.beats.back, this.duration - 0.02);
  }

  get bars() {
    const { back, end } = this.beats;
    return Track.smooth(this.time, 0, 0.2) * (1 - Track.smooth(this.time, back, end));
  }

  playerLift() {
    return 0;
  }

  hidesPlayer() {
    return false;
  }

  get hidesMarks() {
    return true;
  }

  renderUnder() {}

  renderOver() {}

  renderCover(ctx) {
    if (!this.attempt((view) => this.renderSolid(ctx, view))) {
      this.state.render(ctx);
      return;
    }
    this.renderFrame(ctx);
  }

  renderSolid(ctx, view) {
    view.render(ctx);
    view.renderNumbers(ctx);
  }

  renderScreen(ctx) {
    if (this.showsSolid) this.attempt((view) => this.renderSolid(ctx, view));
    this.renderFrame(ctx);
  }

  get showsSolid() {
    return this.view !== null;
  }

  renderFrame(ctx) {
    CinematicOverlay.renderFill(ctx, this.ultimate.settings.colors?.core ?? DAGGER_SCENES.white, this.flash());
    CinematicOverlay.renderBars(ctx, CONFIG.ultimate.bars, this.bars);
  }
}
