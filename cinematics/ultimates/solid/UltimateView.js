import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Comfort } from '../../../systems/Comfort.js';
import { CinematicOverlay } from '../../CinematicOverlay.js';
import { Easing } from '../../Easing.js';
import { Track } from '../../worldEnd/Track.js';
import { InkFrames } from './InkFrames.js';

const { bars, flash, slow, unit } = SOLID_ULTIMATE;

export class UltimateView {
  constructor(cinematic, picture) {
    this.cinematic = cinematic;
    this.picture = picture;
    this.inkFrames = new InkFrames(cinematic.art);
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
    this.renderNumbers(ctx, opacity);
    CinematicOverlay.renderFill(ctx, cinematic.art.colors.core, Comfort.flash(fill) * Easing.clamp01(1 - (time - strikeAt) / flash.duration));
  }

  get numberEye() {
    const { cinematic: { shown }, picture } = this;
    const steady = picture.play.tempo.snap + this.view.numberWait;
    return this.time < steady ? picture.see(steady, shown) : picture.eye;
  }

  spreadNumbers() {
    const { view, picture: { ground } } = this;
    const eye = this.numberEye;
    const placed = [];
    return this.cinematic.state.damageNumbers.numbers.map((number) => {
      const { x, y, depth, scale } = eye.project(ground.place(number, view.numberHigh));
      const size = Math.min(view.numberMost, Math.max(view.numberSize, scale / unit));
      const tall = number.size * size * view.numberGap * Math.max(...number.style.pop.map((key) => key.scale));
      const wide = tall * number.text.length * 0.6;
      const edge = view.numberEdge + wide / 2;
      const spot = { number, x: Math.min(CONFIG.canvas.width - edge, Math.max(edge, x)), y, size, wide, tall, seen: depth > 0 };
      const meets = (other) => Math.abs(other.x - spot.x) < (other.wide + wide) / 2 && Math.abs(other.y - spot.y) < (other.tall + tall) / 2;
      const start = Math.max(spot.y, view.numberTop);
      spot.y = start;
      let side = -1;
      for (let blocker = placed.find(meets); blocker; blocker = placed.find(meets)) {
        spot.y = blocker.y + side * ((blocker.tall + tall) / 2 + 0.01);
        if (spot.y >= view.numberTop) continue;
        side = 1;
        spot.y = start;
      }
      if (spot.seen) placed.push(spot);
      return spot;
    }).filter(({ seen }) => seen);
  }

  renderNumbers(ctx, opacity) {
    const { ground } = this.picture;
    const eye = this.numberEye;
    const settled = Track.smooth(this.picture.top(this.time), 0.6, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    this.spreadNumbers().forEach(({ number, x, y, size }) => {
      const real = eye.project(ground.place(number));
      const scale = size + (real.scale / unit - size) * settled;
      ctx.save();
      ctx.translate(x + (real.x - x) * settled, y + (real.y - y) * settled);
      ctx.scale(scale, scale);
      ctx.translate(-number.x, -number.y);
      number.render(ctx);
      ctx.restore();
    });
    ctx.restore();
  }

  renderBars(ctx) {
    const { settings } = this.cinematic;
    const { barsTo = bars.to } = this.view;
    const squeeze = 1 + slow.bars * this.picture.play.hush(this.time);
    CinematicOverlay.renderBars(ctx, settings.bars, squeeze * Track.smooth(this.time, 0, bars.from) * (1 - Track.smooth(this.time, barsTo, this.cinematic.duration)));
  }
}
