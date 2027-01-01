import { OLD_STAR } from '../../data/yori/oldStar.js';
import { SeededRandom } from '../SeededRandom.js';

export class StarGroove {
  constructor(from, angle, length, seed) {
    const { lines, step, rough, past } = OLD_STAR.groove;
    const random = new SeededRandom(seed);
    Object.assign(this, { from, angle, age: 0, length: length + past });
    this.lines = lines.map(([aside, width]) => ({ width, points: Array.from({ length: Math.ceil(this.length / step) + 1 }, (_, index) => [index * step, aside + random.range(-rough, rough)]) }));
  }

  get share() {
    return Math.min(1, this.age / OLD_STAR.groove.time);
  }

  get heat() {
    const { time, cool } = OLD_STAR.groove;
    return Math.max(0, 1 - Math.max(0, this.age - time) / cool);
  }

  update(dt) {
    this.age += dt;
  }

  render(ctx) {
    const { colors, groove: { hot } } = OLD_STAR;
    const { share, heat, length } = this;
    ctx.save();
    ctx.translate(this.from.x, this.from.y);
    ctx.rotate(this.angle);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.lines.forEach(({ width, points }) => {
      const reached = points.filter(([along]) => along <= length * share);
      if (reached.length < 2) return;
      const trace = (shift) => {
        ctx.beginPath();
        reached.forEach(([x, y]) => ctx.lineTo(x, y + shift));
      };
      [[colors.worn, width, width * 0.3, 0.45], [colors.ink, width, 0, 0.95], [hot, width * 0.45, 0, heat * 0.9]].forEach(([color, wide, shift, opacity]) => {
        if (opacity <= 0) return;
        trace(shift);
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = wide;
        ctx.stroke();
      });
    });
    ctx.restore();
  }
}
