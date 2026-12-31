import { MOON } from '../../data/katana/moon.js';
import { MOON_BAR } from '../../data/stackBars.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { MoonShape } from '../../render/MoonShape.js';
import { SeededRandom } from '../../render/SeededRandom.js';

const TAU = Math.PI * 2;
const { middle: MIDDLE, moon: DISC, crescent: CRESCENT, tips: TIPS, glow: GLOW, shards: SHARDS, petals: PETALS, sweep: SWEEP } = MOON_BAR;
const { colors: COLORS } = MOON;

export class MoonBar {
  static pieces = MOON.points;

  constructor() {
    const shards = new SeededRandom(SHARDS.seed);
    const petals = new SeededRandom(PETALS.seed);
    this.shards = Array.from({ length: MoonBar.pieces }, () => Array.from({ length: SHARDS.count }, () => shards.range(0, TAU)));
    this.petals = Array.from({ length: PETALS.count }, (_, index) => ({ x: petals.range(...PETALS.from), at: index / PETALS.count, turn: petals.range(0, TAU) }));
  }

  get height() {
    return MOON_BAR.height;
  }

  static place(index) {
    const ring = CRESCENT.size.length - 1 - Math.floor(index / 2);
    const side = index % 2 ? 1 : -1;
    return { x: side * (CRESCENT.from + ring * CRESCENT.gap), size: CRESCENT.size[ring], side };
  }

  static trace(ctx, size, side) {
    const { open, bite } = CRESCENT;
    const middle = side > 0 ? 0 : Math.PI;
    ctx.beginPath();
    ctx.arc(0, 0, size, middle - side * open, middle + side * open, side < 0);
    ctx.arc(-side * size * bite, 0, size, middle + side * open, middle - side * open, side > 0);
    ctx.closePath();
  }

  render(ctx, meter, strength) {
    const pulse = 0.5 + 0.5 * Math.sin(meter.time * GLOW.rate);
    ctx.save();
    ctx.translate(0, MIDDLE);
    this.renderTips(ctx, meter);
    if (meter.full) GlowDisc.render(ctx, 0, 0, GLOW.radius, COLORS.glow, (GLOW.opacity + GLOW.pulse * pulse) * strength);
    for (let index = 0; index < meter.pieces; index++) this.renderCrescent(ctx, meter, index, strength);
    this.renderMoon(ctx, meter);
    this.renderSweep(ctx, meter.sweep);
    if (meter.full) this.renderPetals(ctx, meter.time);
    ctx.restore();
  }

  renderTips(ctx, meter) {
    const lit = meter.full ? COLORS.light : meter.share > 0 ? COLORS.shade : TIPS.empty;
    for (const [color, wide, inset] of [[COLORS.ink, TIPS.wide, 0], [lit, TIPS.inner, 1]]) {
      ctx.fillStyle = color;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * (TIPS.from + inset), -wide);
        ctx.lineTo(side * (TIPS.to - inset * 4), 0);
        ctx.lineTo(side * (TIPS.from + inset), wide);
        ctx.fill();
      }
    }
  }

  renderCrescent(ctx, meter, index, strength) {
    const { x, size, side } = MoonBar.place(index);
    const lit = meter.lit(index);
    const pop = meter.pop(index);
    const grown = 1 + pop * CRESCENT.pop;
    ctx.save();
    ctx.translate(x, 0);
    ctx.save();
    ctx.scale(grown, grown);
    if (lit > 0.5) GlowDisc.render(ctx, 0, 0, size * GLOW.piece, COLORS.glow, (0.35 + pop * 0.5) * strength);
    MoonBar.trace(ctx, size, side);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = CRESCENT.line;
    ctx.stroke();
    ctx.fillStyle = CRESCENT.empty;
    ctx.fill();
    ctx.globalAlpha *= lit;
    ctx.fillStyle = meter.full ? COLORS.light : COLORS.body;
    ctx.fill();
    ctx.restore();
    const fall = meter.fall(index);
    if (fall < 1) this.renderShards(ctx, index, fall);
    ctx.restore();
  }

  renderShards(ctx, index, fall) {
    const { far, drop, size, turn } = SHARDS;
    this.shards[index].forEach((angle, part) => {
      ctx.save();
      ctx.globalAlpha *= 1 - fall;
      ctx.translate(Math.cos(angle) * far[0] * fall, Math.sin(angle) * far[1] * fall + drop * fall * fall);
      ctx.rotate(angle + fall * turn);
      ctx.fillStyle = part % 2 ? COLORS.body : COLORS.shade;
      ctx.fillRect(-size[0] / 2, -size[1] / 2, ...size);
      ctx.restore();
    });
  }

  renderMoon(ctx, meter) {
    const points = meter.shown * MOON.points;
    const low = Math.floor(points);
    const from = MOON.lit[low];
    const lit = from + ((MOON.lit[low + 1] ?? from) - from) * (points - low);
    const grown = 1 + meter.pop(meter.pieces - 1) * DISC.pop;
    ctx.save();
    ctx.scale(grown, grown);
    MoonShape.render(ctx, DISC.radius, lit, { colors: COLORS, tilt: DISC.tilt, line: DISC.line, back: DISC.back });
    ctx.restore();
  }

  renderSweep(ctx, sweep) {
    if (sweep >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - sweep;
    ctx.strokeStyle = COLORS.light;
    ctx.lineWidth = SWEEP.line * (1 - sweep) + 0.6;
    for (const middle of [0, Math.PI]) {
      ctx.beginPath();
      ctx.ellipse(Math.cos(middle) * SWEEP.reach * sweep, 0, 6 + 6 * sweep, SWEEP.tall, 0, middle - 1.2, middle + 1.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderPetals(ctx, time) {
    const { color, pace, drift, rise, drop, size, turn } = PETALS;
    ctx.fillStyle = color;
    for (const petal of this.petals) {
      const share = (time * pace + petal.at) % 1;
      ctx.save();
      ctx.globalAlpha *= Math.sin(share * Math.PI);
      ctx.translate(petal.x + share * drift, rise + share * drop);
      ctx.rotate(time * turn + petal.turn);
      ctx.beginPath();
      ctx.ellipse(0, 0, ...size, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
}
