import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Track } from '../../worldEnd/Track.js';

const { unit } = SOLID_ULTIMATE;
const SIDESTEPS = [-1, 1, -2, 2, -3, 3, -4, 4];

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
      const spot = { number, x: Math.min(CONFIG.canvas.width - edge, Math.max(edge, x)), y: Math.max(y, view.numberTop), size, wide, tall, seen: depth > 0 };
      this.settle(spot, placed, edge);
      if (spot.seen) placed.push(spot);
      return spot;
    }).filter(({ seen }) => seen);
  }

  settle(spot, placed, edge) {
    const { x, y, wide, tall } = spot;
    const beside = SIDESTEPS.map((step) => x + step * wide).filter((at) => at >= edge && at <= CONFIG.canvas.width - edge);
    const free = [x, ...beside].some((at) => {
      Object.assign(spot, { x: at, y });
      this.stack(spot, placed);
      return spot.y + tall / 2 <= this.view.numberBottom;
    });
    if (free) return;
    Object.assign(spot, { x, y });
    this.stack(spot, placed);
  }

  stack(spot, placed) {
    const { y: start, wide, tall } = spot;
    const meets = (other) => Math.abs(other.x - spot.x) < (other.wide + wide) / 2 && Math.abs(other.y - spot.y) < (other.tall + tall) / 2;
    let side = -1;
    for (let blocker = placed.find(meets); blocker; blocker = placed.find(meets)) {
      spot.y = blocker.y + side * ((blocker.tall + tall) / 2 + 0.01);
      if (spot.y >= this.view.numberTop) continue;
      side = 1;
      spot.y = start;
    }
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
