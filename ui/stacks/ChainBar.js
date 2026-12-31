import { CURRENT } from '../../data/dagger/current.js';
import { DAGGER_GAUGE } from '../../data/dagger/effects.js';
import { CHAIN_BAR } from '../../data/stackBars.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../../render/SeededRandom.js';

const { middle: MIDDLE, link: LINK, sag: SAG, joints: JOINTS, dagger: DAGGER, glow: GLOW, bolt: BOLT, sparks: SPARKS, sweep: SWEEP } = CHAIN_BAR;
const { colors: COLORS } = DAGGER_GAUGE;

export class ChainBar {
  static pieces = CURRENT.links;

  get height() {
    return CHAIN_BAR.height;
  }

  static place(index, { tight, time }) {
    const off = index - (ChainBar.pieces - 1) / 2;
    const loose = 1 - tight;
    return { x: off * LINK.gap, y: (SAG * (off === 0 ? 1 : 0.45) + Math.sin(time * 2 + index) * 0.5) * loose, turn: off * -0.1 * loose };
  }

  render(ctx, meter, strength) {
    const pace = strength < 1 ? 0.25 : 1;
    ctx.save();
    ctx.translate(0, MIDDLE);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (meter.full) GlowDisc.render(ctx, 0, 0, GLOW.full, GLOW.color, GLOW.fullOpacity * strength);
    this.renderJoints(ctx, meter);
    for (const side of [-1, 1]) this.renderDagger(ctx, side, meter.full);
    for (let index = 0; index < meter.pieces; index++) this.renderLink(ctx, meter, index, strength);
    if (meter.shown > 0.02) this.renderBolt(ctx, meter, pace);
    if (meter.full) this.renderSparks(ctx, meter.time * pace, strength);
    if (meter.sweep < 1) this.renderSweep(ctx, meter, strength);
    ctx.restore();
  }

  renderJoints(ctx, meter) {
    for (const [color, wide] of [[COLORS.ink, JOINTS.ink], [meter.share > 0 ? JOINTS.color : JOINTS.empty, JOINTS.line]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      for (const [from, to, index] of JOINTS.parts) {
        const { y } = ChainBar.place(index, meter);
        ctx.moveTo(from, y);
        ctx.lineTo(to, y);
      }
      ctx.stroke();
    }
  }

  renderDagger(ctx, side, full) {
    const [top, back, edge, light] = full ? DAGGER.full : DAGGER.steel;
    ctx.save();
    ctx.translate(side * DAGGER.x, 0);
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(22, -5.4);
    ctx.quadraticCurveTo(48, -6.4, 68, 0.6);
    ctx.quadraticCurveTo(44, 3.4, 22, 4.2);
    ctx.closePath();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    const steel = ctx.createLinearGradient(0, -6, 0, 5);
    [[0, top], [0.55, back], [0.56, edge], [1, light]].forEach(([at, color]) => steel.addColorStop(at, color));
    ctx.fillStyle = steel;
    ctx.fill();
    const box = (color, ...place) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(...place);
      ctx.fill();
    };
    box(COLORS.ink, 4, -3.6, 18, 7.2, 2);
    for (let wrap = 0; wrap < 4; wrap++) box(DAGGER.grip, 6.5 + wrap * 3.6, -2.2, 2, 4.4, 0.5);
    box(COLORS.ink, 19, -8.4, 5.4, 16.8, 2);
    box(full ? COLORS.link : DAGGER.guard, 20.4, -6.8, 2.6, 13.6, 1.2);
    ctx.restore();
  }

  renderLink(ctx, meter, index, strength) {
    const { x, y, turn } = ChainBar.place(index, meter);
    const lit = meter.lit(index);
    const pop = meter.pop(index);
    const done = lit > 0.98;
    const grown = 1 + pop * LINK.pop;
    const ring = (color, wide) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.roundRect(-LINK.wide / 2, -LINK.tall / 2, LINK.wide, LINK.tall, LINK.tall / 2);
      ctx.stroke();
    };
    ctx.save();
    ctx.translate(x, y);
    if (done) GlowDisc.render(ctx, 0, 0, GLOW.radius, GLOW.color, (GLOW.opacity + pop * 0.5) * strength);
    ctx.rotate(turn);
    ctx.scale(grown, grown);
    ring(COLORS.ink, LINK.ink);
    ring(COLORS.empty, LINK.line);
    if (lit > 0.01) {
      const reach = LINK.wide + LINK.ink;
      ctx.beginPath();
      ctx.rect(-reach / 2, -LINK.tall, reach * lit, LINK.tall * 2);
      ctx.clip();
      ring(meter.full ? COLORS.full : done ? COLORS.link : COLORS.fill, done ? LINK.lit : LINK.line);
    }
    ctx.restore();
  }

  static traceBolt(ctx, from, to, beat, spread) {
    const random = new SeededRandom(BOLT.seed + beat * 13);
    const steps = Math.max(2, Math.round((to - from) / BOLT.step));
    ctx.beginPath();
    for (let step = 0; step <= steps; step++) ctx.lineTo(from + ((to - from) * step) / steps, step > 0 && step < steps ? random.range(-0.5, 0.5) * spread : 0);
  }

  renderBolt(ctx, meter, pace) {
    ChainBar.traceBolt(ctx, BOLT.from, BOLT.from * (1 - 2 * meter.shown), Math.floor(meter.time * BOLT.rate * pace), meter.full ? BOLT.fullSpread : BOLT.spread);
    for (const [wide, opacity, color] of BOLT.lines) {
      ctx.save();
      ctx.globalAlpha *= opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.stroke();
      ctx.restore();
    }
  }

  renderSparks(ctx, time, strength) {
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.strokeStyle = SPARKS.color;
    ctx.lineWidth = SPARKS.line;
    ctx.beginPath();
    for (let index = 0; index < SPARKS.count * 2; index++) {
      const side = index % 2 ? 1 : -1;
      const random = new SeededRandom(SPARKS.seed + index * 31 + Math.floor(time * SPARKS.rate + index * 0.37) * 7);
      if (random.next() > SPARKS.chance) continue;
      const x = side * (SPARKS.from + random.next() * SPARKS.reach);
      const rise = random.range(4, 9);
      ctx.moveTo(x, 0);
      ctx.lineTo(x + side * 3, -rise);
      ctx.lineTo(x + side * 7, -rise * 0.8);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderSweep(ctx, { sweep, time }, strength) {
    const [from, to] = SWEEP.from.map((at, index) => at + SWEEP.far[index] * sweep);
    GlowDisc.render(ctx, to, 0, GLOW.radius, GLOW.color, (1 - sweep) * strength);
    ctx.save();
    ctx.globalAlpha *= 1 - sweep;
    ctx.strokeStyle = COLORS.full;
    ctx.lineWidth = SWEEP.line * (1 - sweep) + 0.6;
    ChainBar.traceBolt(ctx, from, to, Math.floor(time * BOLT.rate), SWEEP.spread);
    ctx.stroke();
    ctx.restore();
  }
}
