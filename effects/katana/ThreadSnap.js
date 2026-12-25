import { THREAD_SNAP } from '../../data/katana/slashes.js';
import { LightThreads } from '../../entities/katana/LightThreads.js';
import { SeededRandom } from '../../render/SeededRandom.js';

export class ThreadSnap {
  constructor(chains, seed = 1 + Math.floor(Math.random() * 90)) {
    const random = new SeededRandom(seed);
    this.age = 0;
    this.pieces = chains.flatMap((chain) => this.halves(chain, random));
  }

  halves(chain, random) {
    const { kick, spread } = THREAD_SNAP;
    const middle = Math.max(1, Math.min(chain.length - 3, Math.round(random.range(0.3, 0.7) * (chain.length - 1))));
    const first = chain[0];
    const end = chain.at(-1);
    const length = Math.hypot(end.x - first.x, end.y - first.y) || 1;
    const along = { x: (end.x - first.x) / length, y: (end.y - first.y) / length };
    return [chain.slice(0, middle + 1), chain.slice(middle + 1)].filter((points) => points.length > 1).map((points, side) => {
      const push = random.range(0.6, 1.2) * kick * (side === 0 ? -0.6 : 1);
      const turn = random.range(-1, 1) * spread;
      return points.map(({ x, y }, index) => {
        const share = side === 0 ? index / points.length : 1 - (index / points.length) * 0.6;
        return { x, y, vx: along.x * push * share - along.y * turn * share, vy: along.y * push * share + along.x * turn * share };
      });
    });
  }

  get alive() {
    return this.age < THREAD_SNAP.life;
  }

  update(realDt) {
    this.age += realDt;
    const keep = Math.exp(-THREAD_SNAP.drag * realDt);
    for (const point of this.pieces.flat()) {
      point.vx *= keep;
      point.vy = point.vy * keep + THREAD_SNAP.fall * realDt;
      point.x += point.vx * realDt;
      point.y += point.vy * realDt;
    }
  }

  render(ctx) {
    LightThreads.stroke(ctx, this.pieces, (1 - this.age / THREAD_SNAP.life) ** 0.7);
  }
}
