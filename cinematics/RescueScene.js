import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Comfort } from '../systems/Comfort.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';
import { SceneCamera } from './SceneCamera.js';
import { StoryScene } from './StoryScene.js';

export class RescueScene extends StoryScene {
  constructor(world, guard, settings) {
    super(world, settings.duration);
    this.guard = guard;
    this.settings = settings;
    const { camera, player } = world;
    this.from = { ...SceneCamera.center(camera), zoom: camera.zoom };
    this.home = { ...world.cameraTarget(), zoom: camera.restZoom };
    this.near = { x: player.x, y: player.y, zoom: camera.restZoom * settings.zoom };
  }

  sow({ count, seed }, make) {
    const random = new SeededRandom(seed);
    return Array.from({ length: count }, (_, index) => make(random, index));
  }

  start() {
    this.update(0);
  }

  get hushed() {
    return true;
  }

  get keepsHands() {
    return true;
  }

  get keepsInput() {
    return this.time >= this.duration - this.settings.keeps;
  }

  skip() {}

  finish() {
    this.guard.release(this.world);
  }

  burst() {
    const { camera } = this.world;
    camera.shake(this.settings.shake);
    camera.zoomPunch(this.settings.burst.zoom);
  }

  get broken() {
    return this.time - this.settings.burst.at;
  }

  get presence() {
    const { in: opens, out } = this.settings.presence;
    return Math.min(this.span(0, opens), 1 - this.span(this.duration - out, out));
  }

  get shown() {
    return Easing.inOut(this.presence);
  }

  get flash() {
    const { opacity, time } = this.settings.flash;
    return this.broken < 0 ? 0 : Comfort.flash(opacity) * (1 - Easing.clamp01(this.broken / time)) ** 1.5;
  }

  get middle() {
    return ScreenFit.middle;
  }

  get body() {
    return this.world.camera.worldToScreen(this.world.player);
  }

  play() {
    const { in: opens, out } = this.settings.presence;
    const leaving = this.duration - out;
    const shown = this.time < leaving
      ? SceneCamera.blend(this.from, this.near, Easing.inOut(this.span(0, opens * 2)))
      : SceneCamera.blend(this.near, this.home, Easing.inOut(this.span(leaving, out)));
    SceneCamera.frame(this.world, shown);
  }

  renderPicture() {}

  renderScreen(ctx) {
    ctx.save();
    this.renderPicture(ctx);
    ctx.restore();
    CinematicOverlay.renderFill(ctx, this.settings.flash.color, this.flash);
    CinematicOverlay.renderBars(ctx, this.settings.bars, this.shown);
  }

  renderPlayer(ctx) {
    const { camera, player, game } = this.world;
    ctx.save();
    camera.apply(ctx);
    player.render(ctx, game.clock);
    ctx.restore();
  }

  fill(ctx, stops, opacity) {
    const { width, height } = CONFIG.canvas;
    const paint = ctx.createLinearGradient(0, 0, 0, height);
    stops.forEach(([at, color]) => paint.addColorStop(at, color));
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
