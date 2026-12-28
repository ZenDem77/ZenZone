import { CONFIG } from '../../data/config.js';
import { DEEP } from '../../data/kiyo/deep.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { StoryScene } from '../StoryScene.js';
import { DeepClock } from './DeepClock.js';
import { DeepFlat } from './DeepFlat.js';
import { DeepSet } from './DeepSet.js';

export class DeepScene extends StoryScene {
  constructor(world, lair, { full, set = new DeepSet() }) {
    const length = full ? 'full' : 'short';
    const times = DEEP.times[length];
    super(world, times.duration);
    this.lair = lair;
    this.full = full;
    this.times = times;
    this.set = set;
    this.cues = DEEP.cues[length].map(([beat, name]) => [DeepClock.time(beat, times), () => world.sound(name)]);
  }

  get hushed() {
    return true;
  }

  get beat() {
    return DeepClock.beat(this.time, this.times);
  }

  get covers() {
    const { dark, back } = DEEP.fade;
    return this.time >= dark && this.time < this.duration - back;
  }

  get black() {
    const { dark, back } = DEEP.fade;
    return Math.min(this.span(0, dark), 1 - this.span(this.duration - back, back));
  }

  skip() {}

  hudAlpha() {
    return 1 - this.black;
  }

  play() {
    this.world.game.sharpen(this.covers ? this.set.sharpness : 1);
  }

  finish() {
    this.leave();
    this.lair.pay(this.world);
    this.world.player.guard(this.world.game.clock, DEEP.guard);
  }

  leave() {
    this.set.free();
    this.world.game.sharpen(1);
  }

  renderCover(ctx) {
    const { width, height } = CONFIG.canvas;
    const picture = this.set.draw(this.beat);
    if (picture) ctx.drawImage(picture, 0, 0, width, height);
    else DeepFlat.render(ctx, this.beat);
  }

  renderScreen(ctx) {
    CinematicOverlay.renderFill(ctx, DEEP.fade.color, this.black);
  }
}
