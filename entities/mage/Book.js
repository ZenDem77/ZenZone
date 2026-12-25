import { CONFIG } from '../../data/config.js';
import { MAGE_BOOK } from '../../data/mage/combat.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { ShapePainter } from '../../render/ShapePainter.js';

const TAU = Math.PI * 2;
const PARTS = ['hand', 'orb', 'float', 'flip', 'strike', 'charge'];

export class Book {
  constructor() {
    this.settings = MAGE_BOOK;
    this.reset();
  }

  reset() {
    this.struckAt = -Infinity;
    this.charge = 0;
  }

  wear(style) {
    this.settings = { ...MAGE_BOOK, ...style, ...Object.fromEntries(PARTS.map((part) => [part, { ...MAGE_BOOK[part], ...style?.[part] }])) };
  }

  strike(clock) {
    this.struckAt = clock;
  }

  flipShare(clock) {
    const { every, duration } = this.settings.flip;
    const since = clock - this.struckAt;
    if (since >= 0 && since < duration) return since / duration;
    if (this.charge > 0) return (clock * 2.6) % 1;
    const beat = ((clock % every) + every) % every;
    return beat < duration ? beat / duration : 1;
  }

  pose(clock) {
    const { float, strike, charge } = this.settings;
    const age = (clock - this.struckAt) / strike.duration;
    const push = age < 0 || age >= 1 ? 0 : age < strike.share ? age / strike.share : 1 - (age - strike.share) / (1 - strike.share);
    return {
      ahead: Math.sin(clock * float.rate) * float.height + push * strike.reach - this.charge * charge.lift,
      turn: Math.sin(clock * float.rate * 0.7) * float.turn,
      push,
    };
  }

  render(ctx, player, clock) {
    const { at, hand, orb } = this.settings;
    const { x, y, radius: unit, aimAngle } = player;
    const { ahead, turn, push } = this.pose(clock);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aimAngle);
    ctx.fillStyle = hand.color ?? player.color;
    ctx.strokeStyle = CONFIG.player.outlineColor;
    ctx.lineWidth = CONFIG.player.outlineWidth * 0.75;
    ctx.beginPath();
    ctx.arc((hand.at[0] + push * 0.2) * unit, hand.at[1] * unit, hand.radius * unit, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate((at[0] + ahead) * unit, at[1] * unit);
    ctx.rotate(turn);
    this.renderBook(ctx, unit * this.settings.size, clock);
    ctx.restore();
    ctx.translate((orb.at[0] + ahead * 1.4) * unit, orb.at[1] * unit);
    this.renderPages(ctx, unit, clock);
    this.renderOrb(ctx, unit, clock, push);
    ctx.restore();
  }

  renderLaid(ctx, unit) {
    ctx.rotate(-Math.PI / 2);
    this.renderBook(ctx, unit * this.settings.size * 1.15, 1);
  }

  renderBook(ctx, unit, clock) {
    const { cover, edge, page, ink, spine, signs, charms } = this.settings;
    const line = CONFIG.classLook.outline.color;
    const leaf = (side, wide) => ({ shape: 'poly', fill: page, stroke: line, width: 1.6, points: [[-0.66, 0], [-0.72, side * wide * 0.5], [-0.64, side * wide], [0.66, side * wide], [0.72, side * wide * 0.5], [0.66, 0]] });
    ShapePainter.draw(ctx, [
      { shape: 'poly', fill: cover, stroke: line, width: 2.4, points: [[-0.84, -1.02], [0.84, -1.02], [0.84, 1.02], [-0.84, 1.02]] },
      ...(edge ? [-0.96, 0.96] : []).map((y) => ({ shape: 'line', stroke: edge, width: 1.8, points: [[-0.7, y], [0.7, y]] })),
      leaf(1, 0.86),
      leaf(-1, 0.86),
      ...signs.map((sign) => ({ mirror: true, stroke: ink, ...sign })),
      ...(charms ?? []),
    ], unit, clock);
    const share = this.flipShare(clock);
    if (share < 1) {
      const across = Math.cos(share * Math.PI);
      const lift = Math.sin(share * Math.PI) * 0.16;
      ShapePainter.draw(ctx, [{ shape: 'poly', fill: page, stroke: line, width: 1.6, points: [[-0.66, 0], [-0.64 + lift, across * 0.86], [0.66 + lift, across * 0.86], [0.66, 0]] }], unit);
    }
    ShapePainter.draw(ctx, [{ shape: 'line', stroke: spine, width: 3, points: [[-0.72, 0], [0.72, 0]] }], unit);
  }

  renderPages(ctx, unit, clock) {
    if (this.charge <= 0) return;
    const { page, ink, charge } = this.settings;
    for (let index = 0; index < charge.pages; index++) {
      const own = Math.min(1, Math.max(0, this.charge * 1.6 - (index / charge.pages) * 0.6));
      const angle = (index / charge.pages) * TAU + clock * charge.rate;
      const reach = charge.radius * unit * (0.35 + 0.65 * own);
      ctx.save();
      ctx.globalAlpha *= own;
      ctx.translate(Math.cos(angle) * reach, Math.sin(angle) * reach * 0.72);
      ctx.rotate(angle + 0.9);
      ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(clock * 7 + index)));
      ShapePainter.draw(ctx, [
        { shape: 'poly', fill: page, width: 1.5, points: [[-0.7, -1], [0.7, -1], [0.7, 1], [-0.7, 1]] },
        { shape: 'line', stroke: ink, width: 1.2, points: [[-0.3, -0.5], [-0.3, 0.5]] },
        { shape: 'line', stroke: ink, width: 1.2, points: [[0.2, -0.5], [0.2, 0.3]] },
      ], charge.size * unit);
      ctx.restore();
    }
  }

  renderOrb(ctx, unit, clock, push) {
    const { orb, charge } = this.settings;
    const beat = 1 + 0.07 * Math.sin(clock * 5) + push * 0.35 + this.charge * 0.7;
    GlowDisc.render(ctx, 0, 0, (orb.glow + (charge.glow - orb.glow) * this.charge) * unit, orb.color, 0.5 + 0.35 * this.charge);
    ShapePainter.draw(ctx, [
      { shape: 'circle', r: orb.radius * beat, fill: orb.color, width: 2 },
      { shape: 'circle', r: orb.radius * beat * 0.5, x: -0.03, y: -0.03, fill: orb.core, stroke: null },
    ], unit);
  }
}
