import { CONFIG } from '../../data/config.js';
import { ENDING_VIEW } from '../../data/ending.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';

export class EndingScene {
  static get supported() {
    return true;
  }

  constructor(stage, timing) {
    this.stage = stage;
    this.timing = timing;
    this.time = 0;
    this.cues = [];
    this.fired = 0;
    this.speech = null;
  }

  prepare() {}

  get ready() {
    return true;
  }

  start() {}

  get finished() {
    return this.time >= this.timing.duration;
  }

  say(lines) {
    this.speech = this.stage.speak(lines);
  }

  update(dt) {
    this.time += dt;
    while (this.fired < this.cues.length && this.time >= this.cues[this.fired][0]) this.cues[this.fired++][1]();
    this.speech?.update(dt);
  }

  skip() {
    if (this.time >= ENDING_VIEW.skip.from) this.time = this.timing.duration;
  }

  dispose() {}

  span(from, length) {
    return Easing.clamp01((this.time - from) / length);
  }

  get score() {
    return null;
  }

  get beds() {
    return {};
  }

  get zoom() {
    const [from, to] = this.timing.zoom;
    return from + (to - from) * Easing.inOut(this.span(0, this.timing.duration));
  }

  between(from, to, share) {
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  }

  render(ctx) {
    this.draw(ctx);
    CinematicOverlay.renderBars(ctx, ENDING_VIEW.bars, 1);
    this.renderSpeech(ctx);
    if (this.stage.canSkip) CinematicOverlay.renderSkipHint(ctx, CONFIG.bossIntro.skip, ENDING_VIEW.bars.height);
  }

  renderSpeech(ctx) {
    const { width, height } = CONFIG.canvas;
    this.speech?.render(ctx, width / 2, height - ENDING_VIEW.bars.height / 2, ENDING_VIEW.speechSize);
  }

  draw() {}
}
