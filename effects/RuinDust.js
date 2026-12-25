import { SOLID_ULTIMATE } from '../data/ultimates/solid.js';
import { SeededRandom } from '../render/SeededRandom.js';

const { unit } = SOLID_ULTIMATE;
const TAU = Math.PI * 2;

export class RuinDust {
  constructor(wound, origin, settings) {
    this.settings = settings;
    this.age = -settings.wait;
    const random = new SeededRandom(settings.seed);
    this.puffs = this.plan(wound, origin, random, settings.puffs);
    this.motes = this.plan(wound, origin, random, settings.motes);
  }

  plan(wound, origin, random, { count, spread, size, speed }) {
    return Array.from({ length: count }, (_, index) => {
      const [from, to] = wound.cuts[index % wound.cuts.length].line;
      const share = random.next();
      const [x, z] = wound.place(from.map((value, axis) => value + (to[axis] - value) * share));
      const way = random.range(0, TAU);
      const fast = random.range(...speed);
      return {
        x: origin.x + x * unit + random.range(-spread, spread), y: origin.y + z * unit + random.range(-spread, spread),
        vx: Math.cos(way) * fast + this.settings.wind[0], vy: Math.sin(way) * fast + this.settings.wind[1],
        size: random.range(...size), last: random.range(0.55, 1), turn: random.range(0, TAU),
      };
    });
  }

  get alive() {
    return this.age < this.settings.life;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    if (this.age <= 0) return;
    ctx.save();
    this.drift(this.puffs, (puff, share) => this.renderPuff(ctx, puff, share));
    this.drift(this.motes, (mote, share) => this.renderMote(ctx, mote, share));
    ctx.restore();
  }

  drift(list, draw) {
    const { life, slow } = this.settings;
    const far = (1 - Math.exp(-slow * this.age)) / slow;
    list.forEach(({ x, y, vx, vy, last, ...own }) => {
      const share = this.age / (life * last);
      if (share < 1) draw({ ...own, x: x + vx * far, y: y + vy * far }, share);
    });
  }

  renderPuff(ctx, { x, y, size }, share) {
    const { opacity, grow, color } = this.settings.puffs;
    const reach = size * (1 + grow * share);
    const soft = ctx.createRadialGradient(x, y, 0, x, y, reach);
    [[0, 'ff'], [0.45, '8c'], [1, '00']].forEach(([at, thick]) => soft.addColorStop(at, `${color}${thick}`));
    ctx.globalAlpha = opacity * Math.min(1, share * 6) * (1 - share) ** 1.3;
    ctx.fillStyle = soft;
    ctx.beginPath();
    ctx.arc(x, y, reach, 0, TAU);
    ctx.fill();
  }

  renderMote(ctx, { x, y, size, turn }, share) {
    const { opacity, color } = this.settings.motes;
    ctx.globalAlpha = opacity * (1 - share) * (0.55 + 0.45 * Math.sin(turn + this.age * 5));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, TAU);
    ctx.fill();
  }
}
