import { CONFIG } from '../../data/config.js';
import { YORI_STAR } from '../../data/yori/ultimate.js';
import { YORI_MOTION, YORI_POSES } from '../../data/yori/look.js';
import { YoriPoses } from '../../entities/yori/YoriPoses.js';
import { TinyOutline } from '../../render/TinyOutline.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { StarView } from './solid/StarView.js';

export class StarScene {
  constructor(state, boss, { flat = false } = {}) {
    const { camera, player } = state;
    Object.assign(this, { state, boss, player, time: 0, finished: false, left: false });
    this.beats = this.settings.beats;
    this.from = { x: camera.viewX + camera.viewWidth / 2, y: camera.viewY + camera.viewHeight / 2, zoom: camera.zoom };
    this.body = { lift: 0, spin: 0 };
    this.lift = 0;
    this.hitAt = boss.time;
    this.kept = { time: boss.time, projectiles: state.projectiles.filter(({ owner }) => owner !== boss) };
    state.projectiles = [];
    this.outlines = [0, 1].map(() => new TinyOutline(YORI_STAR.outline));
    this.prepare();
    this.events = this.timeline().sort((a, b) => a.at - b.at);
    this.act(0);
    this.applyCamera();
    this.view = flat ? null : StarView.open(this);
  }

  prepare() {}

  timeline() {
    return [];
  }

  get duration() {
    return this.beats.end;
  }

  get keepsInput() {
    return this.time >= this.duration - YORI_STAR.keep;
  }

  get hidesMarks() {
    return true;
  }

  get isSolid() {
    if (this.view?.picture.lost) this.fallBack(new Error('The graphics card dropped the 3D scene'));
    return Boolean(this.view);
  }

  fallBack(error) {
    console.warn(error);
    this.view = null;
    this.state.breath.fail(error);
    this.state.game.sharpen(1);
  }

  get covers() {
    return this.isSolid && this.view.covers;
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

  renderCover(ctx) {
    if (this.renderSolid(ctx)) this.renderLetters(ctx);
    else this.state.render(ctx);
  }

  get clock() {
    return this.state.game.clock;
  }

  share(from, to) {
    return Easing.clamp01((this.time - from) / (to - from));
  }

  sound(name, options) {
    this.state.sound(name, options);
  }

  hush(level, time) {
    this.quiet = level < 1;
    this.state.game.audio.hush(level, time);
  }

  pose(name, { blow = false, stiff = YORI_MOTION.springs.sign } = {}) {
    const wanted = blow ? YORI_POSES.blows[name] : YORI_POSES.signs[name] ?? YORI_POSES[name];
    this.boss.figure.staged = { ...YoriPoses.facing(wanted, this.boss.angle), stiff: blow ? YORI_MOTION.springs.blow : stiff };
  }

  update(realDt) {
    const { boss, beats } = this;
    this.time = Math.min(beats.end, this.time + realDt);
    boss.time += realDt;
    while (!this.finished && this.events.length > 0 && this.time >= this.events[0].at - CONFIG.loop.timeEpsilon) this.events.shift().run();
    if (this.finished) return;
    this.act(realDt);
    boss.figure.update(realDt);
    this.applyCamera();
    if (this.isSolid) this.state.game.sharpen(this.view.covers ? this.view.sharpness : 1);
    if (this.time >= beats.end - CONFIG.loop.timeEpsilon) this.finish();
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.leave();
    this.state.clearTimeEffects();
    this.conclude();
  }

  conclude() {}

  leave() {
    if (this.left) return;
    const { state, boss, kept } = this;
    this.left = true;
    if (this.quiet) this.hush(1, 0.05);
    boss.time = kept.time;
    boss.figure.staged = null;
    state.projectiles = kept.projectiles;
  }

  get homeView() {
    const { state: { camera, map }, state } = this;
    const { x, y } = camera;
    camera.follow(state.cameraTarget(), map, CONFIG.mapVisuals.cameraEdgeMargin);
    const view = { x: camera.x + camera.viewWidth / 2, y: camera.y + camera.viewHeight / 2, zoom: camera.restZoom };
    Object.assign(camera, { x, y });
    return view;
  }

  static between(a, b, share) {
    return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, zoom: a.zoom * (b.zoom / a.zoom) ** share };
  }

  framing() {
    const keys = this.cameraKeys();
    const next = keys.findIndex(({ at }) => at >= this.time);
    if (next <= 0) return keys[Math.max(0, next)].spot;
    const [a, b] = [keys[next - 1], keys[next]];
    return StarScene.between(a.spot, b.spot, (b.ease ?? Easing.inOut)(this.share(a.at, b.at)));
  }

  applyCamera() {
    this.shown = this.framing();
    const { x, y, zoom } = this.shown;
    this.state.camera.frame(x, y, zoom);
  }

  hudAlpha() {
    const { out, back } = YORI_STAR.hud;
    return Math.max(1 - Easing.clamp01(this.time / out), this.share(this.beats.end - back, this.beats.end));
  }

  playerLift() {
    return 0;
  }

  hidesPlayer() {
    return true;
  }

  hidesEnemy(enemy) {
    return enemy === this.boss;
  }

  tiny(index, spot, draw, ctx) {
    const { width, from, to } = YORI_STAR.outline;
    const { zoom } = this.state.camera;
    this.outlines[index].render(ctx, spot, width / zoom, Easing.clamp01((from - zoom) / (from - to)), draw);
    draw(ctx);
  }

  drawPlayer(ctx) {
    const { player, clock, body: { lift, spin } } = this;
    const draw = (own) => {
      own.save();
      own.translate(player.x, player.y - lift);
      own.rotate(spin);
      own.translate(-player.x, -player.y);
      player.render(own, clock);
      own.restore();
    };
    if (player.alive) this.tiny(0, { x: player.x, y: player.y - lift }, draw, ctx);
  }

  drawBoss(ctx) {
    const { boss, lift } = this;
    const draw = (own) => {
      own.save();
      own.translate(0, -lift);
      boss.paintBody(own, null, boss, this.clock);
      boss.renderFace(own, this.clock, boss);
      own.restore();
    };
    if (boss.alive) this.tiny(1, { x: boss.x, y: boss.y - lift }, draw, ctx);
  }

  shade(ctx, color, amount) {
    if (amount <= 0) return;
    const { left, top, right, bottom } = this.state.camera.visibleBounds();
    ctx.save();
    ctx.globalAlpha = amount;
    ctx.fillStyle = color;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.restore();
  }

  renderUnder() {}

  renderOver() {}

  renderScreen(ctx) {
    this.renderSolid(ctx);
    this.renderLetters(ctx);
  }

  renderLetters(ctx) {
    const { bars, bars: { time } } = YORI_STAR;
    CinematicOverlay.renderBars(ctx, bars, Easing.out(Easing.clamp01(this.time / time)) * (1 - Easing.inOut(this.share(this.beats.end - time, this.beats.end))));
  }
}
