import { DAGGER_DOMAIN_CUTS } from '../../data/dagger/place.js';
import { Comfort } from '../../systems/Comfort.js';
import { Easing } from '../../cinematics/Easing.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { BoltArt } from './BoltArt.js';

const { life: LIFE, draw: DRAW, size: SIZE, spread: SPREAD, layers: LAYERS, head: HEAD, calm: CALM, forks: FORKS, again: AGAIN, light: LIGHT, sparks: SPARKS } = DAGGER_DOMAIN_CUTS.streak;

export class DashStreak {
  constructor(from, to, { seed = 1, size = 1, wait = 0, owner = null, forks = FORKS.count, target = null } = {}) {
    Object.assign(this, { from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, size, owner });
    const calm = Comfort.reduceFlashes;
    const bolt = BoltArt.strike(this.from, this.to, { seed, size: SIZE * size, spread: SPREAD });
    this.points = bolt.points;
    this.forks = BoltArt.branches(bolt, { seed, count: calm ? Math.min(forks, FORKS.calm) : forks });
    this.again = calm ? null : BoltArt.strike(this.from, this.to, { seed: seed + 97, spread: AGAIN.spread }).points;
    this.sparks = target && !calm ? DashStreak.burst(target, seed) : [];
    this.age = -wait;
  }

  static burst({ x, y, radius }, seed) {
    const random = new SeededRandom(seed + 31);
    const turn = random.range(0, Math.PI * 2);
    return Array.from({ length: SPARKS.count }, (_, index) => {
      const angle = turn + ((index + random.range(-0.3, 0.3)) * Math.PI * 2) / SPARKS.count;
      const [near, far] = [radius * 0.7, radius + random.range(...SPARKS.long)];
      const ahead = (reach) => ({ x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach });
      return BoltArt.strike(ahead(near), ahead(far), { seed: seed + index * 7 }).points;
    });
  }

  get alive() {
    return this.age < LIFE;
  }

  get strength() {
    return (this.owner?.hushed ?? 1) * (Comfort.reduceFlashes ? CALM : 1);
  }

  update(realDt) {
    this.age += realDt;
  }

  at(share) {
    const last = this.points.length - 1;
    const index = Math.min(last - 1, Math.floor(share * last));
    const [a, b] = [this.points[index], this.points[index + 1]];
    const part = share * last - index;
    return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
  }

  between(from, to) {
    const last = this.points.length - 1;
    return [this.at(from), ...this.points.filter((_, index) => index / last > from && index / last < to), this.at(to)];
  }

  renderUnder(ctx) {
    if (this.age < 0 || !this.alive) return;
    const { from, to } = this;
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const wide = LIGHT.wide * this.size;
    ctx.save();
    ctx.globalAlpha *= LIGHT.opacity * this.strength * (1 - this.age / LIFE) ** 1.5;
    ctx.translate((from.x + to.x) / 2, (from.y + to.y) / 2);
    ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x));
    ctx.scale((long / 2 + wide) / wide, 1);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, wide);
    LIGHT.colors.forEach((color, index) => glow.addColorStop(index, color));
    ctx.fillStyle = glow;
    ctx.fillRect(-wide, -wide, wide * 2, wide * 2);
    ctx.restore();
  }

  render(ctx) {
    if (this.age < 0 || !this.alive) return;
    this.renderSides(ctx);
    const tip = Easing.out(Math.min(1, this.age / DRAW));
    const gone = Easing.clamp01((this.age - DRAW) / (LIFE - DRAW));
    const tail = gone ** 1.5;
    if (tip - tail < 0.02) return;
    const points = this.between(tail, tip);
    ctx.save();
    const alpha = ctx.globalAlpha * this.strength * (1 - gone ** 2);
    for (const [color, wide, opacity] of LAYERS) {
      ctx.globalAlpha = alpha * opacity;
      BoltArt.fill(ctx, points, SIZE * this.size * wide * (1 - gone * 0.5), color);
    }
    if (tip < 1) this.renderHead(ctx, points.at(-1), alpha);
    ctx.restore();
  }

  renderSides(ctx) {
    ctx.save();
    const alpha = ctx.globalAlpha * this.strength;
    const thin = SIZE * this.size;
    const draw = (points, size, share) => {
      if (share <= 0) return;
      for (const [color, wide, opacity] of LAYERS.slice(1)) {
        ctx.globalAlpha = alpha * opacity * share;
        BoltArt.fill(ctx, points, size * wide, color);
      }
    };
    const left = Math.max(0, 1 - (this.age - DRAW) / (LIFE - DRAW)) ** 1.6;
    if (this.age > DRAW * 0.6) this.forks.forEach(({ points, size }) => draw(points, size, left));
    if (this.age > DRAW * 0.6) this.sparks.forEach((points) => draw(points, thin * SPARKS.size, 1 - this.age / SPARKS.life));
    if (this.again && this.age > AGAIN.at) draw(this.again, thin * AGAIN.size, 1 - (this.age - AGAIN.at) / AGAIN.life);
    ctx.restore();
  }

  renderHead(ctx, { x, y }, alpha) {
    const angle = Math.atan2(this.to.y - this.from.y, this.to.x - this.from.x);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = HEAD.color;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(HEAD.long, 0);
    ctx.lineTo(0, HEAD.wide);
    ctx.lineTo(-HEAD.long * 1.6, 0);
    ctx.lineTo(0, -HEAD.wide);
    ctx.closePath();
    ctx.fill();
  }
}
