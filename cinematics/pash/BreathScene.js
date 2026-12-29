import { CONFIG } from '../../data/config.js';
import { PASH_SCENES } from '../../data/pash/scenes.js';
import { PashPoses } from '../../entities/pash/PashPoses.js';
import { MoonglassRenderer } from '../../render/MoonglassRenderer.js';
import { ARENA_FLOOR } from '../../data/arena.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { BreathArt } from './BreathArt.js';
import { BreathView } from './solid/BreathView.js';

const STILL = { lift: 0, spin: 0, scale: 1, opacity: 1 };

export class BreathScene {
  constructor(state, boss, { kind, short, flat = false }) {
    const { camera, player } = state;
    Object.assign(this, { state, boss, player, kind, short, time: 0, finished: false, landed: false, left: false });
    this.beats = PASH_SCENES[kind][short ? 'short' : 'full'];
    this.zoom = camera.restZoom;
    this.from = { x: camera.x + camera.viewWidth / 2, y: camera.y + camera.viewHeight / 2, zoom: camera.baseZoom / camera.restZoom };
    this.boss.faceToward(player);
    this.way = this.chooseWay();
    this.spots = { start: { x: player.x, y: player.y }, end: this.endSpot() };
    this.rest = this.restSpot();
    this.rings = [];
    this.body = { ...STILL };
    this.kept = { time: boss.time, angle: boss.angle, projectiles: state.projectiles };
    state.projectiles = [];
    state.mirror.staged = this;
    player.seize(this);
    this.events = this.timeline().sort((a, b) => a.at - b.at);
    this.act();
    this.applyCamera();
    this.view = flat ? null : BreathView.open(this);
  }

  get grips() {
    return true;
  }

  onStruggle() {}

  get duration() {
    return this.beats.end;
  }

  get keepsInput() {
    return this.time >= this.duration - PASH_SCENES.keep;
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

  get flatCovers() {
    return false;
  }

  get covers() {
    return this.isSolid ? this.view.covers : this.flatCovers;
  }

  get clock() {
    return this.state.game.clock;
  }

  chooseWay() {
    const { boss, player, state: { map } } = this;
    const { step, room } = PASH_SCENES.turn;
    const near = Math.hypot(player.x - boss.x, player.y - boss.y) < 1;
    const toward = near ? boss.angle : Math.atan2(player.y - boss.y, player.x - boss.x);
    const wanted = this.reach + room;
    const turns = Array.from({ length: 25 }, (_, index) => Math.ceil(index / 2) * step * (index % 2 ? 1 : -1));
    const turn = turns.find((entry) => map.edgeDistance(boss, toward + entry, player.radius) >= wanted) ?? 0;
    return toward + turn;
  }

  along(distance) {
    const { boss, way } = this;
    return { x: boss.x + Math.cos(way) * distance, y: boss.y + Math.sin(way) * distance };
  }

  restSpot() {
    const { state, player, spots } = this;
    const { camera, map } = state;
    const { x, y } = player;
    Object.assign(player, spots.end);
    this.look = state.wantedLook();
    Object.assign(player, { x, y });
    const target = { x: spots.end.x + this.look.x, y: spots.end.y + this.look.y };
    const margin = CONFIG.mapVisuals.cameraEdgeMargin;
    const middle = (value, size, view) => camera.clampAxis(value - view / 2, size, view, margin) + view / 2;
    return { x: middle(target.x, map.width, camera.viewWidth), y: middle(target.y, map.height, camera.viewHeight), zoom: 1 };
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

  ring({ x, y }, { size = 1, skip = false } = {}) {
    this.rings.push({ x, y, at: this.time, size, skip });
  }

  hit() {
    const { state, player, boss } = this;
    this.landed = true;
    boss.landBreath(this.clock, state);
    player.hitFlashUntil = -Infinity;
    state.camera.shake(PASH_SCENES.shake.hit);
  }

  update(realDt) {
    const { boss, beats } = this;
    this.time = Math.min(beats.end, this.time + realDt);
    boss.time += realDt;
    while (this.events.length > 0 && this.time >= this.events[0].at - CONFIG.loop.timeEpsilon) this.events.shift().run();
    this.act();
    boss.figure.update(realDt);
    boss.other.update(realDt);
    this.applyCamera();
    if (this.isSolid) this.state.game.sharpen(this.view.covers ? this.view.sharpness : 1);
    if (this.time >= beats.end - CONFIG.loop.timeEpsilon) this.finish();
  }

  pose(figure, name, { angle = this.boss.angle, quick = false } = {}) {
    const { poses, stiff } = PASH_SCENES;
    figure.staged = { ...PashPoses.facing(poses[name], angle), stiff: quick ? stiff.quick : stiff.calm };
  }

  finish() {
    if (this.finished) return;
    const { state, player, boss, spots, look } = this;
    const { guard, wait } = PASH_SCENES.after;
    this.finished = true;
    Object.assign(player, spots.end);
    Object.assign(state.look, look);
    state.projectiles = this.kept.projectiles;
    this.leave();
    player.guard(this.clock, guard);
    player.dashCharges = CONFIG.dash.charges;
    player.dashCooldownEndsAt = null;
    boss.calmUntil = boss.time + guard;
    boss.brain.restUntil = boss.time + wait;
    boss.faceToward(player);
  }

  leave() {
    if (this.left) return;
    const { state, player, boss, kept } = this;
    this.left = true;
    if (this.quiet) this.hush(1, 0.05);
    state.mirror.staged = null;
    player.letGo(this);
    Object.assign(boss, { time: kept.time, angle: kept.angle });
    [boss.figure, boss.other].forEach((figure) => Object.assign(figure, { staged: null, blow: null }));
    boss.expression.id = boss.expression.resting;
  }

  static between(a, b, share) {
    return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, zoom: a.zoom + (b.zoom - a.zoom) * share };
  }

  near(spot, zoom) {
    return { x: spot.x, y: spot.y, zoom: zoom >= 1 ? Math.max(1, zoom / this.zoom) : zoom };
  }

  framing() {
    const keys = this.cameraKeys();
    const next = keys.findIndex(({ at }) => at >= this.time);
    if (next <= 0) return keys[Math.max(0, next)].spot;
    const [a, b] = [keys[next - 1], keys[next]];
    return BreathScene.between(a.spot, b.spot, (b.ease ?? Easing.inOut)(this.share(a.at, b.at)));
  }

  applyCamera() {
    const { x, y, zoom } = this.framing();
    this.shown = { x, y, zoom: zoom * this.zoom };
    this.state.camera.frame(x, y, this.shown.zoom);
  }

  hudAlpha() {
    const { out, back } = PASH_SCENES.hud;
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

  drawPlayer(ctx, { x, y, lift, spin, scale, opacity } = { x: this.player.x, y: this.player.y, ...this.body }) {
    const { player, clock } = this;
    if (opacity <= 0 || scale <= 0) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y - lift);
    ctx.rotate(spin);
    ctx.scale(scale, scale);
    ctx.translate(-player.x, -player.y);
    player.render(ctx, clock);
    ctx.restore();
  }

  drawBoss(ctx) {
    const { boss, clock } = this;
    boss.paintBody(ctx, null, boss, clock);
    boss.renderFace(ctx, clock, boss);
  }

  drawReflection(ctx, { x, y, scale = 1, opacity = 1, angle = this.boss.angle, figure = this.boss.other }) {
    const { boss } = this;
    const { angle: own } = boss;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-boss.x, -boss.y);
    boss.angle = angle;
    boss.paintReflection(ctx, { figure }, boss, boss.time);
    boss.angle = own;
    ctx.restore();
  }

  mirrorPlayer(ctx) {
    const { player, body, clock } = this;
    if (!Smoothness.look.glitter || body.opacity <= 0) return;
    MoonglassRenderer.mirrored(ctx, player, clock, { x: player.x, y: player.y + player.radius * 1.9 + body.lift }, ARENA_FLOOR.reflection * body.opacity);
  }

  mirrorBoss(ctx) {
    const { boss, clock } = this;
    if (!Smoothness.look.glitter) return;
    ctx.save();
    ctx.globalAlpha = ARENA_FLOOR.reflection;
    ctx.translate(boss.x, boss.y + boss.radius * 1.9);
    ctx.scale(1, -1);
    ctx.translate(-boss.x, -boss.y);
    boss.paintBody(ctx, null, boss, clock);
    ctx.restore();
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

  renderRings(ctx) {
    this.rings.forEach((ring) => BreathArt.ring(ctx, ring, this.time - ring.at));
  }

  renderCover(ctx) {
    if (this.renderSolid(ctx)) this.renderBars(ctx);
    else if (this.flatCovers) this.renderFlatCover(ctx);
    else this.state.render(ctx);
  }

  renderFlatCover() {}

  renderScreen(ctx) {
    this.renderSolid(ctx);
    this.renderBars(ctx);
  }

  renderBars(ctx) {
    const { bars } = PASH_SCENES;
    const { end } = this.beats;
    CinematicOverlay.renderBars(ctx, bars, Easing.out(Easing.clamp01(this.time / bars.time)) * (1 - Easing.inOut(this.share(end - bars.time * 1.6, end))));
  }
}
