import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Track } from '../../worldEnd/Track.js';

const { unit } = SOLID_ULTIMATE;

export class SolidNumbers {
  constructor(state, picture, now) {
    this.state = state;
    this.picture = picture;
    this.now = now;
  }

  get view() {
    return this.picture.play.view;
  }

  get eye() {
    const { picture } = this;
    const { time, shown } = this.now();
    const steady = picture.play.tempo.snap + this.view.numberWait;
    return time < steady ? picture.see(steady, shown) : picture.eye;
  }

  spread() {
    const { view, picture: { ground } } = this;
    const { eye } = this;
    const placed = [];
    return this.state.damageNumbers.numbers.map((number) => {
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

  render(ctx, opacity) {
    const { ground } = this.picture;
    const { eye } = this;
    const settled = Track.smooth(this.picture.top(this.now().time), 0.6, 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    this.spread().forEach(({ number, x, y, size }) => {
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
}
