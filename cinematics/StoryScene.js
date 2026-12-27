import { CONFIG } from '../data/config.js';
import { STORY_SCENE } from '../data/storyScenes.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';

export class StoryScene {
  constructor(world, duration) {
    this.world = world;
    this.duration = duration;
    this.time = 0;
    this.cues = [];
    this.fired = 0;
    this.skipped = false;
  }

  start() {}

  get finished() {
    return this.time >= this.duration;
  }

  get score() {
    return null;
  }

  get companion() {
    return this.world.companion;
  }

  update(dt) {
    this.time += dt;
    while (this.fired < this.cues.length && this.time >= this.cues[this.fired][0]) this.cues[this.fired++][1]();
    this.play(dt);
  }

  play() {}

  skip() {
    if (this.time < STORY_SCENE.skipAfter) return;
    this.skipped = true;
    this.time = this.duration;
  }

  finish() {}

  span(from, length) {
    return Easing.clamp01((this.time - from) / length);
  }

  get presence() {
    const { time } = STORY_SCENE.bars;
    return Math.min(this.span(0, time), 1 - this.span(this.duration - time, time));
  }

  hudAlpha() {
    return 1 - Math.min(1, this.presence * 2);
  }

  frame(point, zoom) {
    const { player, camera } = this.world;
    const share = Easing.inOut(this.presence);
    camera.frame(player.x + (point.x - player.x) * share, player.y + (point.y - player.y) * share, camera.restZoom + (zoom - camera.restZoom) * share);
  }

  renderWorld() {}

  renderScreen(ctx) {
    CinematicOverlay.renderBars(ctx, STORY_SCENE.bars, Easing.inOut(this.presence));
    if (this.presence > 0.5) CinematicOverlay.renderSkipHint(ctx, CONFIG.bossIntro.skip, STORY_SCENE.bars.height);
  }
}
