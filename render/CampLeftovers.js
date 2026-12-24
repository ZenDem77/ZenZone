import { LEFTOVERS } from '../data/storyScenes.js';
import { SeededRandom } from './SeededRandom.js';

export class CampLeftovers {
  static render(ctx, floor) {
    const { at, counts, seed, columns, gap } = LEFTOVERS;
    const count = counts[floor] ?? 0;
    if (count === 0) return;
    const random = new SeededRandom(seed + floor);
    const spots = Array.from({ length: 5 }, (_, index) => ({ x: at.x + (index % columns) * gap.x + random.range(-8, 8), y: at.y + Math.floor(index / columns) * gap.y + random.range(-6, 6), turn: random.range(-0.4, 0.4), index }));
    spots.slice(0, count).forEach((spot) => CampLeftovers.blanket(ctx, spot));
    spots.slice(0, count).forEach((spot) => CampLeftovers.cup(ctx, { ...spot, x: spot.x + 24, y: spot.y - 12 }));
    const litter = new SeededRandom(seed);
    for (let index = 0; index < count * 2 - 1; index++) CampLeftovers.wrapper(ctx, at.x + litter.range(-26, gap.x * columns), at.y + litter.range(-34, gap.y * 1.5), litter.range(-1.5, 1.5));
  }

  static blanket(ctx, { x, y, turn, index }) {
    const { blankets, outline } = LEFTOVERS.colors;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.fillStyle = blankets[index];
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-20, -13, 40, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha *= 0.4;
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.lineTo(-8, 12);
    ctx.moveTo(6, -12);
    ctx.lineTo(6, 12);
    ctx.stroke();
    ctx.restore();
  }

  static cup(ctx, { x, y }) {
    const { cup, inside, outline } = LEFTOVERS.colors;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(7, 1, 4, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = cup;
    ctx.beginPath();
    ctx.roundRect(-6, -6, 13, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = inside;
    ctx.beginPath();
    ctx.ellipse(0.5, -5, 6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  static wrapper(ctx, x, y, turn) {
    const { wrapper, outline } = LEFTOVERS.colors;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.fillStyle = wrapper;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    [[-6, -3], [-1, -4], [5, -2], [6, 3], [0, 2], [-5, 4]].forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
