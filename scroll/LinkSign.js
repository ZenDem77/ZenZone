import { CURRENT } from '../data/dagger/current.js';
import { LINK_COLORS, LINK_SIGN } from '../data/dagger/scroll.js';
import { ChainLine } from '../entities/dagger/ChainLine.js';

const TAU = Math.PI * 2;
const { long: LONG, round: ROUND, wide: WIDE, gap: GAP, between: BETWEEN, end: END } = LINK_SIGN;

export class LinkSign {
  static trace(ctx, size, open) {
    const [round, straight] = [size * ROUND, size * (LONG - ROUND)];
    ctx.beginPath();
    if (open) ctx.moveTo(straight * (1 - GAP), -round);
    else ctx.moveTo(straight, -round);
    ctx.lineTo(-straight, -round);
    ctx.arc(-straight, 0, round, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(straight, round);
    ctx.arc(straight, 0, round, Math.PI / 2, open ? 0.15 : -Math.PI / 2, true);
    if (!open) ctx.closePath();
  }

  static link(ctx, size, { lit = 0, open = false, tilt = LINK_SIGN.tilt } = {}) {
    const { ink, steel, lit: blue } = LINK_SIGN;
    ctx.save();
    ctx.rotate(tilt);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    LinkSign.trace(ctx, size, open);
    ctx.strokeStyle = ink;
    ctx.lineWidth = size * WIDE.ink;
    ctx.stroke();
    ctx.strokeStyle = steel;
    ctx.lineWidth = size * WIDE.core;
    ctx.stroke();
    ctx.globalAlpha *= lit;
    ctx.strokeStyle = blue;
    ctx.stroke();
    ctx.restore();
  }

  static row(ctx, spots, whole) {
    const { size, room, colors } = BETWEEN;
    spots.slice(1).forEach(({ x, y }, index) => {
      const from = spots[index].x + room;
      const to = x - room;
      const count = Math.max(1, Math.round((to - from) / (size * 1.7)));
      ChainLine.along(ctx, (t) => ({ x: from + (to - from) * t, y }), count, size, colors);
    });
    const last = spots.at(-1);
    if (whole || !last) return;
    ctx.save();
    ctx.translate(last.x + END.away, last.y);
    LinkSign.link(ctx, END.size, { open: true, tilt: END.tilt });
    ctx.restore();
  }

  static chapter(ctx, size, lit) {
    LinkSign.link(ctx, size, { lit });
  }

  static goal(ctx, size, done) {
    LinkSign.link(ctx, size, { lit: done ? 1 : 0, open: !done, tilt: 0 });
  }

  static phase(ctx, size, index, reached) {
    ctx.save();
    if (!reached) ctx.globalAlpha *= 0.55;
    LinkSign.link(ctx, size, { lit: index / CURRENT.links, open: index === 0, tilt: 0 });
    ctx.restore();
  }

  static dot(ctx, radius) {
    const { ink, light } = LINK_SIGN.dot;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fillStyle = light;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  static mark(ctx, size) {
    LinkSign.link(ctx, size, { lit: 1 });
  }

  static get light() {
    return LINK_COLORS.halo;
  }
}
