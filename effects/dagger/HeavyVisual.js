import { DAGGER_COLORS, DAGGER_HEAVY_ART, DAGGER_WISPS } from '../../data/dagger/effects.js';
import { DAGGER_BODY } from '../../data/dagger/figure.js';
import { BoltRush } from '../../entities/dagger/BoltRush.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { FlameTongue } from '../../entities/dagger/FlameTongue.js';
import { BoltRing } from './BoltRing.js';
import { DaggerArt } from './DaggerArt.js';

const TAU = Math.PI * 2;
const { shown: SHOWN, shade: SHADE, gaze: GAZE, lane: LANE } = DAGGER_HEAVY_ART;
const { charge: STREAM } = DAGGER_WISPS;

export class HeavyVisual {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.shown = 0;
    this.shade = 0;
    this.gaze = 0;
    this.stared = 0;
    this.stares = [];
    this.phase = -1;
    this.pushedAt = -Infinity;
    this.route = null;
    this.blow = 0;
    this.ring = null;
  }

  strike(share) {
    this.blow = share;
  }

  update(realDt, player, clock, world) {
    const { heavy, rush } = player;
    const { charging } = heavy;
    const near = (from, to, rate) => from + (to - from) * (1 - Math.exp(-rate * realDt));
    const phase = charging ? heavy.phase(clock) : -1;
    this.time += realDt;
    if (phase > this.phase && phase > 0) this.push(phase, player);
    this.ring?.update(realDt);
    if (this.ring?.gone) this.ring = null;
    this.phase = phase;
    this.shown = near(this.shown, charging ? 1 : 0, charging ? SHOWN.in : SHOWN.out);
    this.shade = near(this.shade, charging ? SHADE.levels[Math.max(0, phase)] : 0, SHADE.rate);
    this.gaze = near(this.gaze, rush?.waits ? 1 : 0, GAZE.rate);
    const stares = player.passive?.stares ?? [];
    if (stares.length > 0) this.stares = stares;
    this.stared = near(this.stared, stares.length > 0 ? 1 : 0, GAZE.rate);
    this.blow = Math.max(0, this.blow - realDt / SHADE.blow);
    if (charging) this.route = player.domain ? null : this.lane(player, clock, world);
  }

  push(phase, player) {
    this.pushedAt = this.time;
    player.body.climb(phase);
    if (phase === player.heavy.phases.length - 1) this.ring = new BoltRing(player, DaggerArt.seed());
  }

  lane(player, clock, world) {
    const phase = Math.max(player.heavy.best > 0 ? 1 : 0, player.heavy.phase(clock));
    const { points, target } = BoltRush.route(player, phase, world);
    return { phase, points, to: points.at(-1), target, reaches: target !== null };
  }

  bodyPose() {
    return null;
  }

  jolt() {
    const age = this.time - this.pushedAt;
    return this.phase > 0 && age < SHADE.jolt ? this.phase * (1 - age / SHADE.jolt) ** 2 : 0;
  }

  renderGround(ctx, player, clock, world) {
    if (this.shade > 0.005 || this.gaze > 0.02 || this.blow > 0) this.renderShade(ctx, player, world);
    if (this.stared > 0.02 && this.stares.length > 0) this.renderDusk(ctx, world);
    this.renderRing(ctx, player);
    if (this.shown > 0.03 && player.heavy.charging && this.route) this.renderLane(ctx, player);
  }

  renderRing(ctx, player) {
    this.ring?.render(ctx, player.hushed ?? 1);
  }

  renderShade(ctx, { x, y }, world) {
    const { left, top, right, bottom } = world.camera.visibleBounds();
    const wide = Math.hypot(right - left, bottom - top) * 0.62;
    const inner = SHADE.light + (GAZE.inner - SHADE.light) * this.gaze;
    const fill = ctx.createRadialGradient(x, y, inner, x, y, wide + (GAZE.outer - wide) * this.gaze);
    fill.addColorStop(0, `${SHADE.color}00`);
    fill.addColorStop(0.45, `${SHADE.color}90`);
    fill.addColorStop(1, SHADE.color);
    ctx.save();
    ctx.globalAlpha *= Math.max(this.shade, this.gaze * GAZE.dark, this.blow ** 1.4);
    ctx.fillStyle = fill;
    ctx.fillRect(left - 60, top - 60, right - left + 120, bottom - top + 120);
    ctx.restore();
  }

  renderDusk(ctx, world) {
    const [first, last] = [this.stares[0], this.stares.at(-1)];
    const apart = Math.hypot(last.x - first.x, last.y - first.y) / 2;
    const [x, y] = [(first.x + last.x) / 2, (first.y + last.y) / 2];
    const { left, top, right, bottom } = world.camera.visibleBounds();
    const fill = ctx.createRadialGradient(x, y, GAZE.inner + apart, x, y, GAZE.outer + apart);
    fill.addColorStop(0, `${SHADE.color}00`);
    fill.addColorStop(0.45, `${SHADE.color}90`);
    fill.addColorStop(1, SHADE.color);
    ctx.save();
    ctx.globalAlpha *= this.stared * GAZE.dark;
    ctx.fillStyle = fill;
    ctx.fillRect(left - 60, top - 60, right - left + 120, bottom - top + 120);
    ctx.restore();
  }

  renderLane(ctx, player) {
    const { points, reaches, phase } = this.route;
    if (points.length < 2) return;
    const { colors, opacity, off, size, wide, gap, spin } = LANE;
    const lit = reaches && this.phase >= 0;
    const colorsNow = { ink: colors.ink, color: lit ? colors.lit : colors.off };
    ctx.save();
    ctx.globalAlpha *= this.shown * (reaches ? opacity : off) * (player.hushed ?? 1);
    ctx.lineCap = 'round';
    points.slice(1).forEach((to, index) => {
      const from = points[index];
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const count = Math.floor(length / gap);
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const start = (this.time * spin) % 1;
      for (let step = 0; step < count; step++) {
        const at = (step + start) / count;
        ChainLine.link(ctx, from.x + (to.x - from.x) * at, from.y + (to.y - from.y) * at, angle, size * wide[phase], step % 2 === 1, colorsNow);
      }
    });
    this.renderMark(ctx, points.at(-1), Math.atan2(points.at(-1).y - points.at(-2).y, points.at(-1).x - points.at(-2).x), colorsNow);
    ctx.restore();
  }

  renderMark(ctx, { x, y }, angle, { ink, color }) {
    const { mark } = LANE;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (const [shade, grow] of [[ink, 2.4], [color, 0]]) {
      ctx.fillStyle = shade;
      for (const side of [1, -1]) {
        ctx.save();
        ctx.rotate(side * 0.7);
        ctx.beginPath();
        for (const [px, py] of [[mark + grow, 0], [0, 2.6 + grow], [-mark - grow, 0], [0, -2.6 - grow]]) ctx.lineTo(px, py);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  render(ctx, player, clock) {
    if (this.gaze > 0.05) this.renderGaze(ctx, player.body.look(clock), this.gaze);
    if (this.stared > 0.05) this.stares.forEach((clone) => this.renderGaze(ctx, clone.body.look(clock), this.stared));
    if (this.shown > 0.03 && player.heavy.charging) this.renderStreams(ctx, player, clock);
  }

  renderStreams(ctx, player, clock) {
    const level = Math.max(0, this.phase);
    const { count, far, long, wide, rate } = STREAM;
    ctx.save();
    const alpha = ctx.globalAlpha * this.shown * (player.hushed ?? 1);
    for (const side of ['right', 'left']) {
      const hand = player.body.hand(clock, side);
      for (let index = 0; index < count[level]; index++) {
        const share = (this.time * rate[level] + index * 0.381) % 1;
        const angle = index * 2.399 + (side === 'left' ? 1.1 : 0) + share * 0.9;
        const reach = far[0] + (far[1] - far[0]) * (index / count[level]);
        const away = reach * (1 - share) ** 1.5;
        ctx.globalAlpha = alpha * Math.min(1, share * 3) * (1 - share * 0.35);
        ctx.fillStyle = index % 3 === 2 ? DAGGER_COLORS.haze : DAGGER_COLORS.smoke;
        ctx.beginPath();
        FlameTongue.trace(ctx, { x: hand.x + Math.cos(angle) * away, y: hand.y + Math.sin(angle) * away, direction: angle, length: long * (0.5 + 0.7 * (1 - share)), width: wide * (1 + level * 0.25), phase: index, rate: 7 }, this.time);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  renderGaze(ctx, { x, y, angle }, strength) {
    const { long, thin, halo, color, glow, tilt } = GAZE;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const light = ctx.createRadialGradient(DAGGER_BODY.eye.x, 0, 0, DAGGER_BODY.eye.x, 0, halo);
    light.addColorStop(0, `${glow}b0`);
    light.addColorStop(1, `${glow}00`);
    ctx.globalAlpha *= strength;
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(DAGGER_BODY.eye.x, 0, halo, 0, TAU);
    ctx.fill();
    ctx.fillStyle = color;
    for (const side of [1, -1]) {
      ctx.save();
      ctx.translate(DAGGER_BODY.eye.x, side * -DAGGER_BODY.eye.y);
      ctx.rotate(side * tilt + Math.PI / 2);
      const reach = long * strength * (side > 0 ? 1 : 0.85);
      ctx.beginPath();
      for (const [px, py] of [[side * reach, 0], [0, thin / 2], [-side * reach * 0.35, 0], [0, -thin / 2]]) ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
