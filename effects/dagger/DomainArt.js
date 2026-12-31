import { DAGGER_PLACE, DAGGER_TRACE } from '../../data/dagger/place.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { FlameTongue } from '../../entities/dagger/FlameTongue.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../../cinematics/Easing.js';
import { DomainTrace } from './DomainTrace.js';

const TAU = Math.PI * 2;
const { grow: GROW, leave: LEAVE, edge: EDGE, ground: GROUND, sheen: SHEEN, flames: FLAMES, outside: OUTSIDE, chains: CHAINS, cracks: CRACKS, hum: HUM, seed: SEED } = DAGGER_PLACE;

export class DomainArt {
  constructor(player) {
    this.player = player;
    this.trace = new DomainTrace();
    this.plan(new SeededRandom(SEED));
    this.reset();
  }

  static still(radius) {
    const art = new DomainArt({ domain: null });
    art.lead({ x: 0, y: 0 }, radius, { grown: 1 });
    return art;
  }

  floor(ctx) {
    ctx.save();
    ctx.fillStyle = GROUND.colors.at(-1)[1];
    ctx.fillRect(-this.radius * 2, -this.radius * 2, this.radius * 4, this.radius * 4);
    this.renderGround(ctx, 1);
    this.renderSheen(ctx, 1);
    ctx.restore();
  }

  plan(random) {
    const spread = ({ count, far, long, wide }) => Array.from({ length: count }, (_, index) => ({ angle: ((index + random.next() * 0.8) / count) * TAU, far: random.range(...far), long: random.range(...long), wide: random.range(...wide), phase: random.range(0, TAU), rate: random.range(...FLAMES.rate) }));
    this.sheens = Array.from({ length: SHEEN.count }, () => ({ angle: random.range(0, TAU), far: random.range(...SHEEN.far), long: random.range(...SHEEN.long), wide: random.range(...SHEEN.wide), phase: random.range(0, TAU), way: random.next() < 0.5 ? 1 : -1 }));
    this.flames = spread(FLAMES.inside);
    this.border = spread(FLAMES.border);
    this.chains = Array.from({ length: CHAINS.count }, (_, index) => ({ angle: ((index * 360) / CHAINS.count + CHAINS.first) * (Math.PI / 180), phase: random.range(0, TAU), shaken: 0 }));
    this.cracks = Array.from({ length: CRACKS.count }, (_, index) => {
      const angle = ((index + random.next() * 0.6) / CRACKS.count) * TAU;
      const long = random.range(...CRACKS.long);
      return Array.from({ length: CRACKS.steps + 1 }, (__, step) => ({ angle: angle + (step === 0 ? 0 : random.range(-CRACKS.off, CRACKS.off) * step ** 0.5), far: 1 - (long * step) / CRACKS.steps }));
    });
  }

  reset() {
    this.trace.reset();
    this.time = 0;
    this.grown = 0;
    this.strain = 0;
    this.center = null;
    this.radius = 0;
    this.view = null;
    this.led = null;
    this.warned = false;
    this.chains.forEach((chain) => { chain.shaken = 0; });
  }

  get shown() {
    return this.center !== null && (this.grown > 0 || this.led !== null);
  }

  get chainColors() {
    return { colors: CHAINS.colors, bright: CHAINS.bright };
  }

  get solid() {
    return this.led !== null || this.player.domain !== null;
  }

  get hole() {
    return Math.max(this.led?.least ?? 0, this.radius * Easing.out(this.grown) + OUTSIDE.room);
  }

  lead(center, radius, shares = {}) {
    if (!this.player.domain) this.begin({ center, settings: { radius } });
    this.led = { grown: this.grown, drain: 0, loose: 0, least: 0, ...shares };
    this.grown = this.led.grown;
  }

  handOver() {
    this.led = null;
    this.fill();
  }

  fill() {
    this.grown = 1;
  }

  update(realDt, clock, world) {
    const { domain } = this.player;
    this.time += realDt;
    this.trace.update(realDt);
    if (domain) this.trace.grow(this.player.cuts.row.finished, this.player);
    this.view = world.camera?.visibleBounds?.() ?? null;
    this.chains.forEach((chain) => { chain.shaken = Math.max(0, chain.shaken - CHAINS.answer.fall * realDt); });
    if (this.led) {
      this.grown = this.led.grown;
      return;
    }
    if (domain && !this.center) this.begin(domain);
    this.grown = Easing.clamp01(this.grown + (domain ? realDt / GROW : -realDt / LEAVE));
    if (domain) this.warn(domain, clock, world);
    else if (this.center && this.grown === 0) this.reset();
  }

  begin({ center, settings }) {
    this.reset();
    this.center = { ...center };
    this.radius = settings.radius;
  }

  warn(domain, clock, world) {
    const warns = domain.warns(clock);
    this.strain = warns ? Math.max(0.01, 1 - domain.left(clock) / domain.settings.warning) : 0;
    if (warns && !this.warned) world.sound('domainWarn');
    this.warned = warns;
  }

  answer(index) {
    const chain = this.chains[(index * 5) % this.chains.length];
    chain.shaken = 1;
    return this.foot(chain);
  }

  foot({ angle }) {
    const { x, y } = this.center;
    return { x: x + Math.cos(angle) * this.radius, y: y + Math.sin(angle) * this.radius };
  }

  rim(angle) {
    const wave = EDGE.waves.reduce((sum, [count, rate, size]) => sum + Math.sin(angle * count + this.time * rate) * size, 0);
    return (this.radius + EDGE.over) * Easing.out(this.grown) + wave;
  }

  traceRim(ctx) {
    for (let step = 0; step < EDGE.steps; step++) {
      const angle = (step / EDGE.steps) * TAU;
      const far = this.rim(angle);
      if (step === 0) ctx.moveTo(Math.cos(angle) * far, Math.sin(angle) * far);
      else ctx.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
    }
    ctx.closePath();
  }

  centered(ctx, draw) {
    ctx.save();
    ctx.translate(this.center.x, this.center.y);
    draw(ctx.globalAlpha * (this.solid ? 1 : this.grown));
    ctx.restore();
  }

  under(ctx) {
    if (!this.shown) return;
    this.centered(ctx, (alpha) => {
      this.renderGround(ctx, alpha);
      this.renderSheen(ctx, alpha);
      this.renderFlames(ctx, this.flames, alpha);
      if (this.strain > 0) this.renderCracks(ctx, alpha);
    });
    if (this.player.body) this.trace.under(ctx, this.player.body.figure, this.solid ? 1 : this.grown);
  }

  renderGround(ctx, alpha) {
    const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
    GROUND.colors.forEach(([at, color]) => fill.addColorStop(at, color));
    ctx.globalAlpha = alpha * GROUND.opacity;
    ctx.fillStyle = fill;
    ctx.beginPath();
    this.traceRim(ctx);
    ctx.fill();
  }

  renderSheen(ctx, alpha) {
    const size = this.radius * Easing.out(this.grown);
    ctx.strokeStyle = SHEEN.color;
    ctx.lineCap = 'round';
    for (const { angle, far, long, wide, phase, way } of this.sheens) {
      const lit = 0.5 + 0.5 * Math.sin(phase + this.time * SHEEN.rate);
      const from = angle + this.time * SHEEN.turn * way;
      ctx.globalAlpha = alpha * SHEEN.opacity * lit;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.arc(0, 0, size * far, from, from + long);
      ctx.stroke();
    }
  }

  seen(flames, share) {
    if (!this.view) return flames;
    const { left, top, right, bottom } = this.view;
    return flames.filter(({ angle, far, long }) => {
      const reach = this.radius * far * share;
      const [atX, atY] = [this.center.x + Math.cos(angle) * reach, this.center.y + Math.sin(angle) * reach];
      return atX > left - long && atX < right + long && atY > top - long && atY < bottom + long;
    });
  }

  renderFlames(ctx, all, alpha, outward = false) {
    const share = Easing.out(this.grown);
    const flames = this.seen(all, share);
    const [flat, up] = FLAMES.up;
    FLAMES.colors.forEach((color, layer) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * FLAMES.opacity[layer];
      const size = FLAMES.sizes[layer];
      ctx.beginPath();
      for (const { angle, far, long, wide, phase, rate } of flames) {
        const reach = this.radius * far * share;
        const direction = outward ? Math.atan2(Math.sin(angle) * flat - up, Math.cos(angle)) : -Math.PI / 2;
        const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
        FLAMES.group.slice(0, FLAMES.group.length - layer).forEach(([aside, tall, lean], index) => {
          FlameTongue.trace(ctx, { x: x - Math.sin(direction) * aside * wide, y: y + Math.cos(direction) * aside * wide, direction: direction + lean, length: long * tall * size * share, width: wide * tall * size, phase: phase + index * 1.7, rate, sway: FLAMES.sway, steps: FLAMES.steps }, this.time);
        });
      }
      ctx.fill();
    });
  }

  renderCracks(ctx, alpha) {
    const shown = this.strain ** 0.6;
    ctx.lineJoin = 'round';
    for (const [color, wide, opacity] of [[CRACKS.dark, CRACKS.dent, 0.85], [CRACKS.light, CRACKS.wide, 0.4 + 0.55 * this.strain]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide * (0.5 + 0.5 * this.strain);
      ctx.globalAlpha = alpha * opacity;
      ctx.beginPath();
      for (const crack of this.cracks) {
        const steps = Math.max(1, Math.ceil(shown * (crack.length - 1)));
        for (let step = 0; step <= steps; step++) {
          const { angle, far } = crack[step];
          const reach = this.radius * far;
          if (step === 0) ctx.moveTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
          else ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
        }
      }
      ctx.stroke();
    }
  }

  over(ctx) {
    if (!this.shown) return;
    this.trace.over(ctx, this.solid ? 1 : this.grown);
    this.centered(ctx, (alpha) => {
      this.renderOutside(ctx, alpha);
      this.renderFlames(ctx, this.border, alpha, true);
      this.chains.forEach((chain, index) => this.renderChain(ctx, chain, alpha, this.fallen(index), this.isLit(index)));
    });
  }

  renderOutside(ctx, alpha) {
    const { gray, shade, dark, wide } = OUTSIDE;
    const share = alpha * Math.max(this.grown, this.led?.drain ?? 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-wide, -wide, wide * 2, wide * 2);
    ctx.arc(0, 0, this.hole, 0, TAU, true);
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = gray * share;
    ctx.fillStyle = '#808080';
    ctx.fill('evenodd');
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = dark * share;
    ctx.fillStyle = shade;
    ctx.fill('evenodd');
    ctx.restore();
  }

  fallen(index) {
    const { spread } = CHAINS.loose;
    const order = (index * 5) % this.chains.length;
    return Easing.clamp01(((this.led?.loose ?? 0) * (this.chains.length + spread) - order) / spread);
  }

  isLit(index) {
    return (index * 5) % this.chains.length < this.trace.level * DAGGER_TRACE.lit;
  }

  crowded(chain) {
    const foot = this.foot(chain);
    return [...(this.player.domain?.inside ?? [])].some((enemy) => enemy.alive && Math.hypot(enemy.x - foot.x, enemy.y - foot.y) < enemy.radius + CHAINS.near.room);
  }

  renderChain(ctx, chain, alpha, fallen = 0, lit = false) {
    if (fallen >= 1) return;
    const { angle, phase, shaken } = chain;
    const { lean, sway, answer, links, size, fade, near, foot, colors, bright, loose: LOOSE } = CHAINS;
    const rise = CHAINS.rise * (1 - fallen ** 2) - LOOSE.under * fallen;
    const share = Easing.out(this.grown);
    const [x, y] = [Math.cos(angle) * this.radius * share, Math.sin(angle) * this.radius * share];
    const tight = this.strain ** 0.5;
    const loose = Math.sin(phase + this.time * sway.rate) * sway.size * (1 - tight) + Math.sin(this.time * answer.rate) * answer.size * shaken + Math.sin(this.time * HUM.rate + phase) * HUM.size * tight;
    const pointAt = (t) => ({ x: x + Math.cos(angle) * lean * t * share + loose * Math.sin(t * Math.PI), y: y + (Math.sin(angle) * lean - rise) * t * share });
    const shade = lit || shaken > 0.35 || tight > 0.4 ? bright : colors;
    const strength = alpha * share * (this.crowded(chain) ? near.opacity : 1) * (1 - fallen ** 3);
    ctx.save();
    ctx.globalAlpha = strength;
    ctx.fillStyle = foot.color;
    ctx.beginPath();
    ctx.ellipse(x, y, foot.long, foot.wide, 0, 0, TAU);
    ctx.fill();
    for (let link = 0; link <= links; link++) {
      const t = link / links;
      const [at, next] = [pointAt(t), pointAt(Math.min(1, t + 0.02))];
      ctx.globalAlpha = strength * (1 - fade * t ** 1.6);
      ChainLine.link(ctx, at.x, at.y, link === links ? -Math.PI / 2 : Math.atan2(next.y - at.y, next.x - at.x), size, link % 2 === 1, shade);
    }
    ctx.restore();
  }
}
