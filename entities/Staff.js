import { CONFIG } from '../data/config.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { ShapePainter } from '../render/ShapePainter.js';

const BELL = [[0, 0.07], [0.1, 0.17], [0.34, 0.23], [0.5, 0.36], [0.58, 0.38], [0.58, 0]];

export class Staff {
  constructor() {
    this.settings = CONFIG.classAttacks.summon.staff;
    this.reset();
  }

  reset() {
    this.struckAt = -Infinity;
    this.rangAt = -Infinity;
    this.charge = 0;
  }

  wear(style) {
    const base = CONFIG.classAttacks.summon.staff;
    const parts = ['pole', 'hook', 'hand', 'bell'].map((part) => [part, { ...base[part], ...style?.[part] }]);
    this.settings = { ...base, ...style, ...Object.fromEntries(parts) };
  }

  strike(clock) {
    this.struckAt = clock;
    this.rangAt = clock;
  }

  ring(clock) {
    this.rangAt = clock;
  }

  pose(clock) {
    const { swing, charge, ring, idle } = this.settings;
    const age = (clock - this.struckAt) / swing.duration;
    const moving = age >= 0 && age < 1;
    const forward = !moving ? 0 : age < swing.strikeShare ? 1 - (1 - age / swing.strikeShare) ** 2 : (1 - (age - swing.strikeShare) / (1 - swing.strikeShare)) ** 2;
    const rung = clock - this.rangAt;
    const sway = rung >= 0 && rung < 3 ? ring.angle * Math.exp(-rung * ring.fade) * Math.sin(rung * ring.rate) : 0;
    return {
      turn: idle.angle * Math.sin(clock * idle.rate) - swing.reach * forward + charge.back * this.charge,
      lift: charge.lift * this.charge,
      sway: sway * (1 - this.charge * 0.8),
    };
  }

  render(ctx, player, clock) {
    const { hand } = this.settings;
    const { x, y, radius: unit, aimAngle } = player;
    const { turn, lift, sway } = this.pose(clock);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aimAngle + turn);
    ctx.translate(lift * unit, 0);
    this.renderPole(ctx, unit, clock, sway);
    ctx.fillStyle = hand.color ?? player.color;
    ctx.strokeStyle = CONFIG.player.outlineColor;
    ctx.lineWidth = CONFIG.player.outlineWidth * 0.75;
    ctx.beginPath();
    ctx.arc(hand.at[0] * unit, hand.at[1] * unit, hand.radius * unit, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  renderLaid(ctx, unit) {
    ctx.translate(-0.3 * unit, -0.9 * unit);
    this.renderPole(ctx, unit, 0, 0);
  }

  renderPole(ctx, unit, clock, sway) {
    const { pole, hook, bell, bells, charge, charms } = this.settings;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    [[CONFIG.player.outlineColor, 3.5], [null, 0]].forEach(([outline, extra]) => {
      ctx.lineWidth = pole.width + extra;
      ctx.strokeStyle = outline ?? pole.color;
      ctx.beginPath();
      ShapePainter.traceLine(ctx, [pole.from, pole.to], unit, false);
      ctx.stroke();
      ctx.strokeStyle = outline ?? hook.color;
      ctx.beginPath();
      Staff.traceHook(ctx, hook.points, unit);
      ctx.stroke();
    });
    this.renderWrap(ctx, unit);
    ShapePainter.draw(ctx, charms, unit, clock);
    const [endX, endY] = hook.points.at(-1);
    for (let index = 0; index < bells; index++) {
      ctx.save();
      ctx.translate((endX - index * 0.42) * unit, (endY + index * 0.34) * unit);
      ctx.rotate(-Math.PI / 2 + 0.3 + sway * (1 - index * 0.25));
      if (this.charge > 0) GlowDisc.render(ctx, 0.3 * unit, 0, charge.glow.radius * unit * (0.6 + 0.4 * this.charge), charge.glow.color, charge.glow.opacity * this.charge);
      Staff.renderBell(ctx, bell, unit * bell.size * (1 - index * 0.2));
      ctx.restore();
    }
  }

  renderWrap(ctx, unit) {
    const { from, to, wrap } = this.settings.pole;
    const at = (share) => from.map((value, axis) => value + (to[axis] - value) * share);
    ctx.strokeStyle = wrap.color;
    ctx.lineWidth = wrap.width;
    ctx.beginPath();
    ShapePainter.traceLine(ctx, [at(wrap.from), at(wrap.to)], unit, false);
    ctx.stroke();
  }

  static traceHook(ctx, [start, first, second, end], unit) {
    ctx.moveTo(start[0] * unit, start[1] * unit);
    ctx.bezierCurveTo(first[0] * unit, first[1] * unit, second[0] * unit, second[1] * unit, end[0] * unit, end[1] * unit);
  }

  static renderBell(ctx, { color, shade, mouth }, unit) {
    ShapePainter.draw(ctx, [
      { shape: 'circle', x: 0.6, y: 0, r: 0.1, fill: mouth, width: 1.6 },
      { shape: 'symmetric', points: BELL, fill: color, width: 2 },
      { shape: 'line', points: [[0.46, -0.27], [0.46, 0.27]], stroke: shade, width: 2 },
    ], unit);
  }
}
