import { KATANA_SENSES } from '../../data/katana/senses.js';
import { Petal } from '../../effects/katana/Petal.js';

const DEGREES = Math.PI / 180;

export class PetalPair {
  constructor() {
    this.reset();
  }

  get settings() {
    return KATANA_SENSES.petal.pair;
  }

  reset() {
    this.time = 0;
    this.since = 0;
    this.left = 0;
    this.moon = null;
    this.petals = this.settings.spots.map(() => ({ open: 0, x: 0, y: 0, angle: 0, flip: 1 }));
  }

  update(realDt, moon, left) {
    const { open, close, gap, follow } = this.settings;
    this.time += realDt;
    this.since = left > 0 || this.left > 0 ? this.since + realDt : 0;
    this.left = left;
    if (!moon.spot) return;
    const fresh = this.petals.every((petal) => petal.open === 0);
    this.petals.forEach((petal, index) => {
      const wanted = index < left && this.since >= index * gap;
      petal.open = Math.min(1, Math.max(0, petal.open + (wanted ? realDt / open : -realDt / close)));
      const goal = this.goal(index, moon);
      const share = fresh ? 1 : 1 - Math.exp(-follow * realDt);
      petal.x += (goal.x - petal.x) * share;
      petal.y += (goal.y - petal.y) * share;
      petal.angle = goal.angle;
      petal.flip = goal.flip;
    });
  }

  goal(index, { spot, radius }) {
    const { spots, bob } = this.settings;
    const [turn, reach] = spots[index];
    const beat = this.time * bob.rate * 2 + index * 2.1;
    const angle = turn * DEGREES + Math.sin(beat * 0.6) * 0.06;
    return {
      x: spot.x + Math.cos(angle) * radius * reach,
      y: spot.y + Math.sin(angle) * radius * reach + Math.sin(beat) * bob.size,
      angle: angle + Math.PI / 2 + Math.cos(beat) * bob.turn,
      flip: 0.82 + 0.18 * Math.cos(beat * 0.8),
    };
  }

  drop() {
    const petal = this.petals.findLast(({ open }) => open > 0);
    if (!petal) return null;
    petal.open = 0;
    return { x: petal.x, y: petal.y, size: this.settings.size };
  }

  render(ctx) {
    const { drift } = KATANA_SENSES.petal;
    for (const { open, x, y, angle, flip } of this.petals) {
      if (open <= 0) continue;
      const pop = 1 + 2.2 * (open - 1) ** 3 + 1.2 * (open - 1) ** 2;
      Petal.render(ctx, { x, y, size: this.settings.size * Math.max(0.05, pop), angle: angle + (1 - open) * 1.6, flip, color: drift.colors[0], back: drift.back, vein: drift.vein, line: drift.line, opacity: Math.min(1, open * 2) });
    }
  }
}
