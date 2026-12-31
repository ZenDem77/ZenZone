import { CONFIG } from '../../data/config.js';
import { BLOOD } from '../../data/reaper/blood.js';
import { BLOOD_BAR } from '../../data/stackBars.js';
import { SeededRandom } from '../../render/SeededRandom.js';

const TAU = Math.PI * 2;
const { back: BACK, edge: EDGE, steel: STEEL, shine: SHINE, notch: NOTCH, shaft: SHAFT, joint: JOINT, surface: SURFACE, glow: GLOW, grin: GRIN, eyes: EYES, drips: DRIPS, splash: SPLASH, sweep: SWEEP, tally: TALLY } = BLOOD_BAR;
const { ink: INK, color: DARK, light: LIGHT } = BLOOD.drops;

export class BloodBar {
  static pieces = BLOOD.marks.length;

  constructor() {
    const random = new SeededRandom(SPLASH.seed);
    this.splashes = Array.from({ length: BloodBar.pieces }, () => Array.from({ length: SPLASH.count }, () => random.range(-2.8, -0.3)));
  }

  get height() {
    return BLOOD_BAR.height;
  }

  static curve([from, first, second, to], share) {
    const left = 1 - share;
    const at = (axis) => left ** 3 * from[axis] + 3 * left ** 2 * share * first[axis] + 3 * left * share ** 2 * second[axis] + share ** 3 * to[axis];
    return { x: at(0), y: at(1) };
  }

  static back(share) {
    return BloodBar.curve(BACK, share);
  }

  static edge(share) {
    return BloodBar.curve(EDGE, 1 - share);
  }

  static between(share, rise = 0) {
    const [top, low] = [BloodBar.back(share), BloodBar.edge(share)];
    return { x: (top.x + low.x) / 2, y: (top.y + low.y) / 2 + rise };
  }

  static trace(ctx) {
    ctx.beginPath();
    ctx.moveTo(...BACK[0]);
    ctx.bezierCurveTo(...BACK[1], ...BACK[2], ...BACK[3]);
    ctx.bezierCurveTo(...EDGE[1], ...EDGE[2], ...EDGE[3]);
    ctx.closePath();
  }

  static shade(ctx, colors) {
    const shade = ctx.createLinearGradient(0, BLOOD_BAR.height * -0.95, 0, -10);
    colors.forEach((color, index) => shade.addColorStop(index / (colors.length - 1), color));
    return shade;
  }

  render(ctx, meter, strength) {
    const { time, full, tight, sweep } = meter;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.renderShaft(ctx);
    if (full) this.renderGlow(ctx, time, strength);
    BloodBar.trace(ctx);
    ctx.strokeStyle = INK;
    ctx.lineWidth = NOTCH.ink;
    ctx.stroke();
    ctx.fillStyle = BloodBar.shade(ctx, STEEL);
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (meter.shown > 0) this.renderBlood(ctx, meter.shown, time);
    this.renderNotches(ctx);
    ctx.restore();
    if (tight > 0.02) this.renderGrin(ctx, tight);
    this.renderJoint(ctx);
    if (full) this.renderDrips(ctx, time);
    for (let index = 0; index < meter.pieces; index++) {
      const fall = meter.fall(index);
      if (fall < 1) this.renderSplash(ctx, index, fall);
    }
    if (sweep < 1) this.renderSweep(ctx, sweep);
    if (meter.tally > 1) this.renderTally(ctx, meter);
    ctx.restore();
  }

  renderTally(ctx, { tally, tallyPop }) {
    const share = Math.min(1, tally / TALLY.most);
    const text = `${TALLY.word} ×${tally}`;
    ctx.save();
    ctx.translate(TALLY.x, TALLY.y);
    ctx.scale(1 + TALLY.pop * tallyPop, 1 + TALLY.pop * tallyPop);
    ctx.font = `bold italic ${TALLY.size + TALLY.grow * share}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = TALLY.ink;
    ctx.lineWidth = TALLY.line;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = share === 1 ? TALLY.full : TALLY.color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  renderShaft(ctx) {
    for (const [color, wide] of SHAFT.lines) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(...SHAFT.from);
      ctx.quadraticCurveTo(...SHAFT.bend, ...SHAFT.to);
      ctx.stroke();
    }
    const { color, from, gap, count, line } = SHAFT.wrap;
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.beginPath();
    for (let index = 0; index < count; index++) {
      ctx.moveTo(from + index * gap, SHAFT.from[1] - 3);
      ctx.lineTo(from + index * gap + 2.6, SHAFT.from[1] + 1.8);
    }
    ctx.stroke();
  }

  renderGlow(ctx, time, strength) {
    const pulse = 1 - GLOW.pulse * (0.5 - 0.5 * Math.sin(time * GLOW.rate));
    BloodBar.trace(ctx);
    ctx.strokeStyle = GLOW.color;
    for (const [wide, opacity] of GLOW.lines) {
      ctx.save();
      ctx.globalAlpha *= opacity * pulse * strength;
      ctx.lineWidth = wide;
      ctx.stroke();
      ctx.restore();
    }
  }

  renderBlood(ctx, share, time) {
    const front = share >= 1 ? BACK[3][0] - 10 : BloodBar.between(share).x;
    const { wave, rate, steps } = SURFACE;
    const top = -BLOOD_BAR.height - 6;
    ctx.fillStyle = BloodBar.shade(ctx, [DARK, BLOOD_BAR.blood, LIGHT]);
    ctx.beginPath();
    ctx.moveTo(BACK[0][0] + 10, top);
    for (let step = 0; step <= steps; step++) ctx.lineTo(front + Math.sin(time * rate + step * 0.9) * wave, top * (1 - step / steps));
    ctx.lineTo(BACK[0][0] + 10, 0);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha *= SHINE.opacity;
    ctx.strokeStyle = SHINE.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let at = 0.04; at < share; at += 0.03) {
      const { x, y } = BloodBar.back(at);
      ctx.lineTo(x, y + SHINE.inset);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderNotches(ctx) {
    for (const [color, wide] of [[INK, NOTCH.ink], [NOTCH.color, NOTCH.line]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      for (let mark = 1; mark < BloodBar.pieces; mark++) {
        const [top, low] = [BloodBar.back(mark / BloodBar.pieces), BloodBar.edge(mark / BloodBar.pieces)];
        ctx.moveTo(top.x, top.y - 2);
        ctx.lineTo(low.x, low.y + 2);
      }
      ctx.stroke();
    }
  }

  renderGrin(ctx, wide) {
    const { from, to, teeth, open, bite } = GRIN;
    const spots = (rise) => Array.from({ length: teeth + 1 }, (_, index) => BloodBar.between(from + ((to - from) * index) / teeth, rise(index, Math.sin((index / teeth) * Math.PI)) * wide));
    ctx.fillStyle = GRIN.mouth;
    ctx.beginPath();
    [...spots((_, arch) => 1 - arch * open * 0.6), ...spots((_, arch) => 1 + arch * open).reverse()].forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.fill();
    ctx.strokeStyle = GRIN.color;
    ctx.lineWidth = GRIN.line;
    ctx.beginPath();
    spots((index, arch) => 2 + (index % 2 ? 1 : -1) * arch * bite * 0.6).forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.stroke();
    ctx.fillStyle = EYES.color;
    EYES.at.forEach((share, index) => {
      const [top, low] = [BloodBar.back(share), BloodBar.edge(share)];
      ctx.save();
      ctx.translate(top.x + (low.x - top.x) * EYES.rise, top.y + (low.y - top.y) * EYES.rise);
      ctx.rotate(index ? 0.35 : -0.35);
      ctx.beginPath();
      ctx.ellipse(0, 0, EYES.size[0], EYES.size[1] * wide, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
  }

  renderJoint(ctx) {
    ctx.beginPath();
    ctx.arc(JOINT.x, JOINT.y, JOINT.radius, 0, TAU);
    ctx.fillStyle = SHAFT.lines[2][0];
    ctx.fill();
    ctx.strokeStyle = SHAFT.lines[0][0];
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  renderDrips(ctx, time) {
    ctx.fillStyle = LIGHT;
    for (let index = 0; index < DRIPS.count; index++) {
      const share = (time * DRIPS.pace + index * 0.27) % 1;
      const { x, y } = BloodBar.edge((index + 1) / (DRIPS.count + 1));
      const low = y + 1 + share * share * DRIPS.drop;
      ctx.save();
      ctx.globalAlpha *= 1 - share ** 3;
      ctx.beginPath();
      ctx.moveTo(x, low - 4);
      ctx.quadraticCurveTo(x + 3, low, x, low + 2);
      ctx.quadraticCurveTo(x - 3, low, x, low - 4);
      ctx.fill();
      ctx.restore();
    }
  }

  renderSplash(ctx, index, fall) {
    const { x, y } = BloodBar.edge((index + 0.6) / BloodBar.pieces);
    ctx.save();
    ctx.globalAlpha *= 1 - fall;
    this.splashes[index].forEach((angle, part) => {
      ctx.fillStyle = part % 2 ? LIGHT : DARK;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * SPLASH.far[0] * fall, y - 6 + Math.sin(angle) * SPLASH.far[1] * fall + SPLASH.drop * fall * fall, SPLASH.size * (1 - fall * 0.6), 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  renderSweep(ctx, sweep) {
    const front = sweep * (1 + SWEEP.long);
    ctx.save();
    ctx.globalAlpha *= 1 - sweep;
    ctx.strokeStyle = SWEEP.color;
    ctx.lineWidth = SWEEP.line * (1 - sweep) + 0.5;
    ctx.beginPath();
    for (let at = Math.max(0, front - SWEEP.long); at <= Math.min(1, front); at += 0.03) {
      const { x, y } = BloodBar.edge(at);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}
