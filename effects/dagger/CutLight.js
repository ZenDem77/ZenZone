import { DAGGER_COLORS, DAGGER_CUTS } from '../../data/dagger/effects.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../../cinematics/Easing.js';

const { life: LIFE, draw: DRAW, steps: STEPS, core: CORE, edge: EDGE, ink: INK, smoke: SMOKE, shards: SHARDS } = DAGGER_CUTS;

export class CutLight {
  constructor({ x, y, angle, long, bow = 0, wide = 1, shards = 0, seed = 1, strength = 1, owner = null }) {
    Object.assign(this, { x, y, angle, long, bow, wide, strength, owner });
    this.age = 0;
    const random = new SeededRandom(seed);
    this.wisps = Array.from({ length: SMOKE.parts }, (_, index) => ({ drift: (index - (SMOKE.parts - 1) / 2) * random.range(0.6, 1.2), long: random.range(0.7, 1), at: random.range(-0.16, 0.16), wide: random.range(0.6, 1) }));
    this.shards = Array.from({ length: shards }, () => ({ at: random.range(-0.2, 0.95), speed: random.range(...SHARDS.speed), turn: random.range(-SHARDS.spread, SHARDS.spread), long: random.range(0.5, 1), side: random.range(-3, 3) }));
  }

  get alive() {
    return this.age < SMOKE.life;
  }

  get dim() {
    return this.strength * (this.owner?.hushed ?? 1);
  }

  update(realDt) {
    this.age += realDt;
  }

  curve(at) {
    return this.bow * this.long * (1 - at * at);
  }

  trace(ctx, half, from, to, { lift = 0, long = 1 } = {}) {
    const place = (index) => {
      const share = index / STEPS;
      const at = from + (to - from) * share;
      return { x: at * this.long * long, y: this.curve(at) + lift, half: half * Math.sin(Math.PI * share ** CORE.lean) };
    };
    ctx.beginPath();
    for (let index = 0; index <= STEPS; index++) {
      const { x, y, half: wide } = place(index);
      ctx.lineTo(x, y - wide);
    }
    for (let index = STEPS; index >= 0; index--) {
      const { x, y, half: wide } = place(index);
      ctx.lineTo(x, y + wide);
    }
    ctx.closePath();
    ctx.fill();
  }

  place(ctx, draw) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    draw(ctx.globalAlpha * this.dim);
    ctx.restore();
  }

  renderUnder(ctx) {
    const share = Easing.clamp01(this.age / SMOKE.life);
    if (share >= 1) return;
    this.place(ctx, (alpha) => {
      ctx.fillStyle = DAGGER_COLORS.smoke;
      const drawn = Math.min(1, this.age / DRAW);
      for (const { drift, long, at, wide } of this.wisps) {
        ctx.globalAlpha = alpha * SMOKE.opacity * (1 - share) ** 1.3;
        const half = SMOKE.wide * wide * this.wide * (0.6 + 0.7 * share);
        this.trace(ctx, half, -1, -1 + 2 * drawn, { lift: drift * SMOKE.drift * share + at * SMOKE.wide, long: SMOKE.long * long });
      }
    });
  }

  render(ctx) {
    if (this.age >= LIFE) return;
    const tip = -1 + 2 * Math.min(1, this.age / DRAW);
    const dying = Easing.clamp01((this.age - DRAW) / (LIFE - DRAW));
    const tail = -1 + 2 * CORE.eaten * dying ** 1.6;
    if (tip - tail < 0.02) return;
    this.place(ctx, (alpha) => {
      const left = 1 - dying ** 2;
      const half = CORE.wide * this.wide * (1 - 0.5 * dying);
      for (const [color, wide, shown] of [[DAGGER_COLORS.ink, INK.wide, INK.opacity], [DAGGER_COLORS.edge, EDGE.wide, EDGE.opacity], [DAGGER_COLORS.core, 1, 1]]) {
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha * left * shown;
        this.trace(ctx, half * wide, tail, tip);
      }
      this.renderShards(ctx, alpha);
    });
  }

  renderShards(ctx, alpha) {
    const share = this.age / SHARDS.life;
    if (share >= 1) return;
    ctx.fillStyle = DAGGER_COLORS.pale;
    ctx.globalAlpha = alpha * (1 - share);
    for (const { at, speed, turn, long, side } of this.shards) {
      const far = speed * this.age * (1 - share * 0.45);
      const x = at * this.long + Math.cos(turn) * far;
      const y = this.curve(at) + side + Math.sin(turn) * far;
      const reach = SHARDS.long * long * (1 - share * 0.6);
      const [dx, dy] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x - dy * 0.16, y + dx * 0.16);
      ctx.lineTo(x - dx * 0.4, y - dy * 0.4);
      ctx.lineTo(x + dy * 0.16, y - dx * 0.16);
      ctx.closePath();
      ctx.fill();
    }
  }
}
