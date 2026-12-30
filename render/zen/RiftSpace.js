import { STYLE_ART } from '../../data/zenStyle.js';
import { SeededRandom } from '../SeededRandom.js';

const { space } = STYLE_ART;

export class RiftSpace {
  static fill(ctx, { x, y, width, height }, seed, time) {
    const random = new SeededRandom(seed);
    const paint = ctx.createLinearGradient(x, y, x + width, y + height);
    paint.addColorStop(0, space.deep);
    paint.addColorStop(0.5, space.mid);
    paint.addColorStop(1, space.deep);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = paint;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = space.star;
    const alpha = ctx.globalAlpha;
    for (let index = 0; index < space.stars; index++) {
      const size = random.range(1, 2.8);
      const spot = [x + random.next() * width, y + random.next() * height];
      ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.sin(time * 9 + index * 2));
      ctx.fillRect(spot[0] - size / 2, spot[1] - size / 2, size, size);
    }
    ctx.restore();
  }
}
