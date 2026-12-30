import { CURRENT } from '../../data/dagger/current.js';
import { DAGGER_GAUGE } from '../../data/dagger/effects.js';
import { Easing } from '../../cinematics/Easing.js';

const TAU = Math.PI * 2;
const { size: SIZE, flat: FLAT, offset: OFFSET, spacing: SPACING, arc: ARC, turn: TURN, fade: FADE, calm: CALM, bob: BOB, line: LINE, colors: COLORS, pop: POP, lost: LOST, glint: GLINT } = DAGGER_GAUGE;

export class LinkGauge {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.shown = 0;
    this.angle = null;
    this.share = 0;
    this.filled = null;
    this.pops = Array.from({ length: CURRENT.links }, () => Infinity);
    this.falls = Array.from({ length: CURRENT.links }, () => Infinity);
    this.fullAt = Infinity;
  }

  static spots({ x, y }, angle) {
    const middle = (CURRENT.links - 1) / 2;
    return Array.from({ length: CURRENT.links }, (_, index) => {
      const side = (index - middle) * SPACING;
      const back = OFFSET - Math.abs(index - middle) * ARC;
      return { x: x - Math.cos(angle) * back - Math.sin(angle) * side, y: y - Math.sin(angle) * back + Math.cos(angle) * side };
    });
  }

  static shares(share) {
    return Array.from({ length: CURRENT.links }, (_, index) => Easing.clamp01(share * CURRENT.links - index));
  }

  update(realDt, player, clock) {
    const { current, lock } = player;
    const { target } = lock;
    this.time += realDt;
    const wanted = target ? Math.atan2(target.y - player.y, target.x - player.x) : player.body.facing;
    this.angle ??= wanted;
    this.angle += Math.atan2(Math.sin(wanted - this.angle), Math.cos(wanted - this.angle)) * (1 - Math.exp(-TURN * realDt));
    const busy = current.share > 0 || clock - player.lastCombatAt < CALM;
    this.shown += ((busy ? 1 : 0) - this.shown) * (1 - Math.exp(-(busy ? FADE.in : FADE.out) * realDt));
    this.note(current.phase);
    this.share += (current.share - this.share) * (1 - Math.exp(-14 * realDt));
    if (Math.abs(current.share - this.share) < 0.002) this.share = current.share;
    this.pops = this.pops.map((age) => age + realDt);
    this.falls = this.falls.map((age) => age + realDt);
    this.fullAt += realDt;
  }

  note(filled) {
    this.filled ??= filled;
    for (let index = this.filled; index < filled; index++) this.pops[index] = 0;
    for (let index = filled; index < this.filled; index++) this.falls[index] = 0;
    if (filled < this.filled) this.share = Math.min(this.share, (filled + 1) / CURRENT.links);
    if (filled === CURRENT.links && this.filled < filled) this.fullAt = 0;
    this.filled = filled;
  }

  static trace(ctx, size) {
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * FLAT, 0, 0, TAU);
  }

  render(ctx, player) {
    if (this.shown < 0.03 || this.angle === null) return;
    const spots = LinkGauge.spots(player, this.angle);
    const shares = LinkGauge.shares(this.share);
    const full = this.filled === CURRENT.links;
    ctx.save();
    ctx.globalAlpha *= this.shown;
    ctx.lineCap = 'round';
    this.renderJoints(ctx, spots);
    spots.forEach(({ x, y }, index) => {
      ctx.save();
      ctx.translate(x, y + Math.sin(this.time * BOB.rate + index * 0.9) * BOB.size);
      ctx.rotate(this.angle + Math.PI / 2);
      this.renderLink(ctx, index, shares[index], full);
      ctx.restore();
    });
    if (this.fullAt < GLINT.time) this.renderGlint(ctx, spots);
    ctx.restore();
  }

  renderJoints(ctx, spots) {
    for (const [color, wide] of [[COLORS.ink, LINE.ink], [COLORS.joint, LINE.joint]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      spots.slice(1).forEach((spot, index) => {
        const last = spots[index];
        const [dx, dy] = [spot.x - last.x, spot.y - last.y];
        const cut = SIZE / Math.hypot(dx, dy);
        ctx.moveTo(last.x + dx * cut, last.y + dy * cut);
        ctx.lineTo(spot.x - dx * cut, spot.y - dy * cut);
      });
      ctx.stroke();
    }
  }

  renderLink(ctx, index, share, full) {
    const pop = 1 - Easing.clamp01(this.pops[index] / POP.time);
    const size = SIZE * (1 + POP.grow * pop ** 2);
    const lit = index < this.filled;
    LinkGauge.trace(ctx, size);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = LINE.ink;
    ctx.stroke();
    ctx.strokeStyle = COLORS.empty;
    ctx.lineWidth = LINE.steel;
    ctx.stroke();
    if (lit || share > 0.01) {
      ctx.strokeStyle = full ? COLORS.full : lit ? COLORS.link : COLORS.fill;
      ctx.lineWidth = LINE.steel + (lit ? 0.7 : 0);
      ctx.beginPath();
      const half = Math.PI * (lit ? 1 : share);
      ctx.ellipse(0, 0, size, size * FLAT, 0, Math.PI - half, Math.PI + half);
      ctx.stroke();
    }
    const fall = this.falls[index] / LOST.time;
    if (fall >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - fall;
    ctx.translate(0, LOST.fall * fall);
    ctx.scale(1 + fall * 0.5, 1 + fall * 0.5);
    LinkGauge.trace(ctx, SIZE);
    ctx.strokeStyle = COLORS.link;
    ctx.lineWidth = LINE.steel * (1 - fall);
    ctx.stroke();
    ctx.restore();
  }

  renderGlint(ctx, spots) {
    const share = this.fullAt / GLINT.time;
    const [first, last] = [spots[0], spots.at(-1)];
    const at = Easing.clamp01(share * 1.25);
    const long = GLINT.long * Math.sin(Math.PI * share);
    ctx.save();
    ctx.translate(first.x + (last.x - first.x) * at, first.y + (last.y - first.y) * at);
    ctx.rotate(this.angle);
    ctx.fillStyle = COLORS.full;
    ctx.beginPath();
    for (const [x, y] of [[long, 0], [0, GLINT.wide], [-long, 0], [0, -GLINT.wide]]) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
