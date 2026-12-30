import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { BoltArt } from './BoltArt.js';

const { aura: AURA, beats: BEATS, calm: CALM } = DAGGER_WIRE_ART;
const TAU = Math.PI * 2;

export class WireAura {
  constructor(player) {
    this.player = player;
    this.shown = 0;
    this.gather = 0;
    this.active = false;
    this.impact = 0;
    this.left = 0;
    this.seed = 1;
    this.redraw();
  }

  get strength() {
    return this.shown * (this.player.hushed ?? 1) * (Comfort.reduceFlashes ? CALM : 1);
  }

  get gathering() {
    return this.gather > AURA.seen && !this.active;
  }

  get ink() {
    return this.impact > 0 ? AURA.ink : null;
  }

  get rise() {
    return Math.max(this.shown * AURA.rise.wire, this.gathering ? this.gather * AURA.rise.gather : 0);
  }

  strike() {
    this.shown = 1;
    this.active = true;
    this.impact = Comfort.reduceFlashes ? 0 : AURA.impact;
    this.next();
  }

  reset() {
    Object.assign(this, { shown: 0, gather: 0, active: false, impact: 0 });
  }

  update(realDt, active, gather) {
    this.active = active;
    this.gather = gather;
    this.shown = active ? 1 : Math.max(0, this.shown - realDt / AURA.fade);
    this.impact = Math.max(0, this.impact - realDt);
    if (this.shown === 0 && !this.gathering) return;
    this.left -= realDt;
    if (this.left <= 0 && !Comfort.reduceFlashes) this.next();
  }

  next() {
    this.seed = (this.seed % 9973) + 1;
    this.redraw();
  }

  redraw() {
    const random = new SeededRandom(this.seed * 53);
    this.left = BEATS[Math.floor(random.next() * BEATS.length)];
    this.blank = !Comfort.reduceFlashes && random.next() < AURA.arcs.blank;
    const turn = random.range(0, TAU);
    this.spikes = Array.from({ length: AURA.spikes }, (_, index) => ({
      angle: turn + ((index + random.range(-0.32, 0.32)) * TAU) / AURA.spikes,
      far: random.range(...AURA.long) * (random.next() < 0.3 ? 1.35 : 1),
      lean: random.range(-AURA.lean, AURA.lean),
    }));
    this.arcs = WireAura.chosen(AURA.arcs, random);
    this.sparks = WireAura.chosen(AURA.gather, random);
  }

  static chosen({ count, size, pairs }, random) {
    const from = Math.floor(random.next() * pairs.length);
    return Array.from({ length: count }, (_, index) => ({ pair: pairs[(from + index * 3) % pairs.length], size: random.range(...size), seed: 1 + Math.floor(random.next() * 9973) }));
  }

  trace(ctx, share) {
    const { stream } = this.player.body.figure;
    const rush = Math.min(1, Math.hypot(stream.x, stream.y));
    const back = Math.atan2(stream.y, stream.x);
    const gone = this.active ? 0 : 1 - this.shown;
    const { x, y } = this.player;
    ctx.beginPath();
    this.spikes.forEach(({ angle, far, lean }, index) => {
      const along = Math.max(0, Math.cos(angle - back)) * rush;
      const reach = far * share * (1 + AURA.up * Math.max(0, -Math.sin(angle)) * (1 - rush) + AURA.behind * along) * (1 + gone * AURA.burst);
      const near = AURA.base + gone * 14;
      const half = Math.PI / AURA.spikes;
      const root = [x + Math.cos(angle - half) * (near + AURA.inner * share), y + Math.sin(angle - half) * (near + AURA.inner * share)];
      const drag = AURA.drag * along * share;
      const tip = [x + Math.cos(angle + lean) * (near + reach) + Math.cos(back) * drag, y + Math.sin(angle + lean) * (near + reach) + Math.sin(back) * drag];
      if (index === 0) ctx.moveTo(...root);
      else ctx.lineTo(...root);
      ctx.lineTo(...tip);
    });
    ctx.closePath();
  }

  shade(ctx, clock, options) {
    const { body } = this.player;
    body.figure.renderShade(ctx, this.player, body.shown(clock), body.facing, { share: 1, eye: null, ...options });
  }

  renderUnder(ctx, clock) {
    if (this.shown === 0) return;
    const { strength } = this;
    this.renderGlow(ctx, strength);
    ctx.save();
    ctx.lineJoin = 'miter';
    const alpha = ctx.globalAlpha * strength;
    for (const [color, share, opacity] of AURA.layers) {
      ctx.globalAlpha = alpha * opacity;
      ctx.fillStyle = color;
      this.trace(ctx, share);
      ctx.fill();
    }
    ctx.restore();
    for (const [color, width, opacity] of AURA.rims) this.shade(ctx, clock, { color, opacity: strength * opacity, rim: { color, width } });
  }

  renderGlow(ctx, strength) {
    const { reach, flat, opacity, colors } = AURA.glow;
    ctx.save();
    ctx.globalAlpha *= opacity * strength;
    ctx.translate(this.player.x, this.player.y + 8);
    ctx.scale(1, flat);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
    colors.forEach((color, index) => glow.addColorStop(index, color));
    ctx.fillStyle = glow;
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    ctx.restore();
  }

  renderOver(ctx, clock) {
    if (this.gathering) this.renderArcs(ctx, clock, this.sparks.slice(0, Math.ceil(this.gather * this.sparks.length)), AURA.gather.spread, this.gather);
    if (this.shown === 0) return;
    if (!this.ink) this.shade(ctx, clock, { color: AURA.sheen.color, opacity: this.strength * AURA.sheen.opacity });
    this.renderArcs(ctx, clock, this.arcs, AURA.arcs.spread, this.strength);
  }

  renderArcs(ctx, clock, arcs, spread, opacity) {
    if (this.blank) return;
    const joints = this.player.body.joints(clock);
    for (const { pair: [from, to], size, seed } of arcs) BoltArt.render(ctx, BoltArt.strike(joints[from], joints[to], { seed, size, spread }), opacity);
  }
}
