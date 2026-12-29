import { FLOOR_MIST } from '../data/arena.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { Smoothness } from '../systems/Smoothness.js';
import { SeededRandom } from './SeededRandom.js';

export class FloorMist {
  constructor(floor) {
    const { seed, count, size } = FLOOR_MIST;
    const random = new SeededRandom(seed);
    this.time = 0;
    this.puffs = Array.from({ length: count }, () => {
      const angle = random.next() * Math.PI * 2;
      const reach = Math.sqrt(random.next()) * floor * 0.95;
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, size: random.range(...size), phase: random.next() * 6.28, torn: 0, away: { x: 0, y: 0 } };
    });
  }

  at({ x, y, phase, away }) {
    const { drift, rate } = FLOOR_MIST;
    return { x: x + Math.sin(this.time * rate + phase) * drift + away.x, y: y + Math.cos(this.time * rate * 0.8 + phase) * drift * 0.4 + away.y };
  }

  tear({ x, y, angle, radius }, share = 0.2) {
    const { reach, push } = FLOOR_MIST;
    this.puffs.forEach((puff) => {
      const spot = this.at(puff);
      const near = 1 - Math.hypot(spot.x - x, spot.y - y) / (radius + reach);
      if (near <= 0) return;
      puff.torn = Math.min(1, puff.torn + near * share);
      const side = (spot.x - x) * -Math.sin(angle) + (spot.y - y) * Math.cos(angle) < 0 ? -1 : 1;
      puff.away.x += (Math.cos(angle) * 0.6 - Math.sin(angle) * side) * push * near * share;
      puff.away.y += (Math.sin(angle) * 0.6 + Math.cos(angle) * side) * push * near * share;
    });
  }

  update(dt) {
    this.time += dt;
    const back = Math.exp(-dt * FLOOR_MIST.back);
    this.puffs.forEach((puff) => {
      puff.torn = Math.max(0, puff.torn - dt / FLOOR_MIST.close);
      puff.away.x *= back;
      puff.away.y *= back;
    });
  }

  render(ctx, color) {
    const { opacity, flat } = FLOOR_MIST;
    this.puffs.slice(0, Math.ceil(this.puffs.length * Smoothness.look.sparks)).forEach((puff) => {
      const { x, y } = this.at(puff);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, flat);
      GlowDisc.render(ctx, 0, 0, puff.size, color, opacity * (1 - puff.torn) * (0.75 + 0.25 * Math.sin(this.time * 0.7 + puff.phase)));
      ctx.restore();
    });
  }
}
