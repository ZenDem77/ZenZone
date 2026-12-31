import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { BoltArt } from './BoltArt.js';

const { strike: STRIKE } = DAGGER_WIRE_ART;
const { times: TIMES, ground: GROUND, scorch: SCORCH, pool: POOL, ball: BALL, layers: LAYERS } = STRIKE;

export class SkyStrike {
  constructor({ x, y }, above, { seed = 1 } = {}) {
    const random = new SeededRandom(seed * 7 + 3);
    this.x = x;
    this.y = y;
    this.top = { x: x + random.range(...STRIKE.aside), y: above - STRIKE.above };
    this.calm = Comfort.reduceFlashes;
    this.first = this.bolt(seed, STRIKE.forks.first);
    this.second = this.bolt(seed + 211, STRIKE.forks.second);
    this.ground = Array.from({ length: GROUND.count }, (_, index) => {
      const angle = ((index + random.range(-0.3, 0.3)) * Math.PI * 2) / GROUND.count;
      const at = (far) => ({ x: x + Math.cos(angle) * far, y: y + 8 + Math.sin(angle) * far * GROUND.flat });
      return BoltArt.strike(at(GROUND.from), at(random.range(...GROUND.long)), { seed: seed + index * 13, size: GROUND.size, spread: 1.6 });
    });
    this.age = 0;
  }

  bolt(seed, count) {
    const main = BoltArt.strike(this.top, this, { seed, size: STRIKE.size, spread: STRIKE.spread });
    return { points: main.points, forks: BoltArt.branches(main, { seed, count }) };
  }

  get alive() {
    return this.age < SCORCH.life;
  }

  get light() {
    const { age } = this;
    if (this.calm) return Math.max(0, 1 - age / STRIKE.calm.fade) * STRIKE.calm.opacity;
    if (age < TIMES.first) return 1;
    if (age < TIMES.blank) return POOL.blank;
    if (age < TIMES.second) return 0.9;
    return Math.max(0, 1 - (age - TIMES.second) / (TIMES.gone - TIMES.second)) ** 1.6 * 0.8;
  }

  update(realDt) {
    this.age += realDt;
  }

  static pool(ctx, { x, y }, { reach, flat = 1, colors }, opacity) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(1, flat);
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
    colors.forEach((color, index) => light.addColorStop(index / (colors.length - 1), color));
    ctx.fillStyle = light;
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    ctx.restore();
  }

  renderUnder(ctx) {
    if (!this.alive) return;
    const foot = { x: this.x, y: this.y + 8 };
    const { reach, flat, opacity, life, color } = SCORCH;
    SkyStrike.pool(ctx, foot, { reach, flat, colors: [`rgba(${color}, 1)`, `rgba(${color}, 0.6)`, `rgba(${color}, 0)`] }, opacity * (1 - this.age / life));
    if (this.light <= 0) return;
    SkyStrike.pool(ctx, foot, POOL, POOL.opacity * this.light);
    const left = 1 - this.age / GROUND.life;
    if (left > 0) this.ground.forEach((arc) => BoltArt.render(ctx, arc, this.calm ? left * STRIKE.calm.opacity : left ** 0.7));
  }

  renderOver(ctx) {
    const { age, light } = this;
    if (light <= 0) return;
    if (this.calm) this.draw(ctx, this.first, 1, light);
    else if (age < TIMES.first) this.draw(ctx, this.first, 1, 1);
    else if (age >= TIMES.blank) {
      const left = age < TIMES.second ? 1 : 1 - (age - TIMES.second) / (TIMES.gone - TIMES.second);
      this.draw(ctx, this.second, STRIKE.again * left ** 1.4, left ** 0.6);
    }
    SkyStrike.pool(ctx, this, BALL, light);
  }

  draw(ctx, { points, forks }, thick, opacity) {
    ctx.save();
    const alpha = ctx.globalAlpha * opacity;
    for (const [color, wide, share] of LAYERS) {
      ctx.globalAlpha = alpha * share;
      BoltArt.fill(ctx, points, wide * thick, color);
      forks.forEach((fork) => BoltArt.fill(ctx, fork.points, wide * thick * 0.3, color));
    }
    ctx.restore();
  }
}
