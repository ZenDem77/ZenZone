import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Comfort } from '../../../systems/Comfort.js';
import { CinematicOverlay } from '../../CinematicOverlay.js';
import { Easing } from '../../Easing.js';
import { Track } from '../../worldEnd/Track.js';
import { InkFrames } from './InkFrames.js';
import { SolidNumbers } from './SolidNumbers.js';

const { bars, flash, slow } = SOLID_ULTIMATE;

export class UltimateView {
  constructor(cinematic, picture) {
    this.cinematic = cinematic;
    this.picture = picture;
    this.inkFrames = new InkFrames(cinematic.art);
    this.numbers = new SolidNumbers(cinematic.state, picture, () => cinematic);
  }

  get time() {
    return this.cinematic.time;
  }

  get view() {
    return this.picture.play.view;
  }

  get hudAt() {
    return this.view.hudAt ?? this.cinematic.strikeAt;
  }

  get opacity() {
    const { fadeIn, fadeOut } = this.view;
    return Track.smooth(this.time, ...fadeIn) * (1 - Track.smooth(this.time, ...fadeOut));
  }

  get covers() {
    return this.opacity >= 1;
  }

  renderInk(ctx, index, held) {
    ctx.drawImage(this.picture.renderInk(this.inkFrames, index, held, this.cinematic.framing()), 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  }

  render(ctx) {
    const { cinematic, time, opacity } = this;
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(this.picture.render(time, cinematic.shown), 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
    const { closeUpAt, impactAt, strikeAt } = cinematic;
    const { titleEnd = impactAt, fill = flash.opacity } = this.view;
    if (time >= closeUpAt && time < titleEnd) cinematic.closeUp.renderTitle(ctx, (time - closeUpAt) / (titleEnd - closeUpAt));
    if (time < strikeAt) return;
    this.numbers.render(ctx, opacity);
    CinematicOverlay.renderFill(ctx, cinematic.art.colors.core, Comfort.flash(fill) * Easing.clamp01(1 - (time - strikeAt) / flash.duration));
  }

  renderBars(ctx) {
    const { settings } = this.cinematic;
    const { barsTo = bars.to } = this.view;
    const squeeze = 1 + slow.bars * this.picture.play.hush(this.time);
    CinematicOverlay.renderBars(ctx, settings.bars, squeeze * Track.smooth(this.time, 0, bars.from) * (1 - Track.smooth(this.time, barsTo, this.cinematic.duration)));
  }
}
