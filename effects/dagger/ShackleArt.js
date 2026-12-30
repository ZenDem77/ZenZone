import { DAGGER_SHACKLE } from '../../data/dagger/effects.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../../cinematics/Easing.js';
import { DaggerArt } from './DaggerArt.js';

const TAU = Math.PI * 2;
const { size: SIZE, spacing: SPACING, sag: SAG, curl: CURL, wave: WAVE, swing: SWING, tight: TIGHT, fly: FLY, into: INTO, late: LATE, clasp: CLASP, appear: APPEAR, quiet: QUIET, creak: CREAK, pieces: PIECES } = DAGGER_SHACKLE;

export class ShackleArt {
  constructor(skill) {
    this.skill = skill;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.shaken = 0;
    this.tight = 0;
    this.age = 0;
    this.side = 1;
    this.hand = null;
    this.end = null;
    this.from = null;
    this.flown = 1;
    this.middle = null;
    this.speed = { x: 0, y: 0 };
    this.pieces = [];
    this.walked = 0;
    this.creakedAt = -Infinity;
    this.steps = null;
  }

  get shown() {
    return this.end !== null && this.hand !== null;
  }

  lock(cast = false) {
    const { player } = this.skill;
    this.age = cast ? -APPEAR.wait : APPEAR.time;
    this.from = this.end;
    this.flown = this.from ? 0 : 1;
    this.shaken = 1;
    this.tight = 0;
    this.walked = 0;
    this.steps = null;
    this.hand = player.body.hand(player.body.motion.clock ?? 0);
    this.end = this.goal();
    this.middle ??= this.hang(this.hand, this.end);
  }

  goal() {
    const { target, loose, player } = this.skill;
    if (!target) return loose ? { ...loose.place } : null;
    return DaggerArt.ahead(target, DaggerArt.toward(target, player), target.radius * INTO);
  }

  hang(from, to) {
    const long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const [x, y] = [-(to.y - from.y) / long, (to.x - from.x) / long];
    if (Math.abs(y) > SAG.sure) this.side = Math.sign(y);
    const [near, far] = SAG.deep;
    const deep = (near + (far - near) * Easing.clamp01(long / SAG.reach)) * (1 - this.tight) * this.side;
    return { x: (from.x + to.x) / 2 + x * deep, y: (from.y + to.y) / 2 + y * deep };
  }

  update(realDt, clock, world) {
    this.time += realDt;
    this.pieces.forEach((piece) => { piece.age += realDt; });
    this.pieces = this.pieces.filter(({ age, life }) => age < life);
    const goal = this.goal();
    if (!goal) {
      this.end = null;
      this.middle = null;
      return;
    }
    const { skill } = this;
    this.age += realDt;
    this.hand = skill.player.body.hand(clock);
    this.flown = Math.min(1, this.flown + realDt / FLY);
    this.shaken = Math.max(0, this.shaken - realDt / WAVE.time);
    this.tight += ((skill.isLate(clock) ? 1 : 0) - this.tight) * (1 - Math.exp(-TIGHT * realDt));
    const out = Easing.out(this.flown);
    this.end = this.from && this.flown < 1 ? { x: this.from.x + (goal.x - this.from.x) * out, y: this.from.y + (goal.y - this.from.y) * out } : goal;
    this.follow(realDt);
    this.creak(clock, world);
  }

  follow(realDt) {
    const goal = this.hang(this.hand, this.end);
    this.middle ??= goal;
    const dt = Math.min(realDt, SWING.most);
    const stiff = SWING.stiff * (1 + this.tight * SWING.tight);
    const keep = Math.exp(-SWING.drag * (1 + this.tight) * dt);
    for (const axis of ['x', 'y']) {
      this.speed[axis] = (this.speed[axis] + (goal[axis] - this.middle[axis]) * stiff * dt) * keep;
      this.middle[axis] += this.speed[axis] * dt;
    }
    const away = Math.hypot(goal.x - this.middle.x, goal.y - this.middle.y);
    const least = SWING.far * (1 - this.tight);
    if (away <= least) return;
    const pull = 1 - least / away;
    this.middle.x += (goal.x - this.middle.x) * pull;
    this.middle.y += (goal.y - this.middle.y) * pull;
  }

  creak(clock, world) {
    const { target, chain, settings } = this.skill;
    if (!target) return;
    const { steps } = this;
    this.steps = { x: target.x, y: target.y };
    if (!steps) return;
    this.walked += Math.hypot(target.x - steps.x, target.y - steps.y);
    if (this.walked < CREAK.every || clock - this.creakedAt < CREAK.gap) return;
    this.walked = 0;
    this.creakedAt = clock;
    world.sound(CREAK.sound, { at: target, pitch: 1 + CREAK.rise * Easing.clamp01((clock - chain.from) / settings.lasts) });
  }

  line() {
    const { hand, end, middle, tight, shaken, time } = this;
    const curve = ChainLine.curve(hand, middle, end);
    const long = Math.hypot(end.x - hand.x, end.y - hand.y) || 1;
    const [x, y] = [-(end.y - hand.y) / long, (end.x - hand.x) / long];
    const loose = (1 - tight) * Math.min(1, long / SAG.reach);
    const pointAt = (t) => {
      const at = curve(t);
      const swell = Math.sin(t * Math.PI);
      const aside = Math.sin(t * TAU) * CURL * loose
        + Math.sin(t * WAVE.turns - time * WAVE.rate) * WAVE.size * shaken ** 2 * swell
        + Math.sin(time * LATE.hum.rate) * LATE.hum.size * tight * swell;
      return { x: at.x + x * aside, y: at.y + y * aside };
    };
    return { pointAt, long };
  }

  colors() {
    const { chain } = this.skill.player.dagger;
    return this.tight > 0.5 ? LATE : chain;
  }

  shatter(kind) {
    if (!this.shown) return;
    const { pointAt, long } = this.line();
    const { most, speed, drop, life, spin } = PIECES[kind];
    const random = new SeededRandom(DaggerArt.seed());
    const count = Math.min(most, Math.max(4, Math.round(long / (SPACING * 2))));
    const colors = this.colors();
    this.pieces = Array.from({ length: count }, (_, index) => {
      const at = pointAt((index + 0.5) / count);
      const way = random.range(0, TAU);
      const fast = random.range(...speed);
      return { ...at, colors, vx: Math.cos(way) * fast, vy: Math.sin(way) * fast + drop, angle: random.range(0, TAU), spin: random.range(-spin, spin), flat: index % 2 === 1, life: random.range(...life), age: 0 };
    });
    this.end = null;
    this.middle = null;
  }

  render(ctx, clock) {
    const { player } = this.skill;
    ctx.save();
    ctx.globalAlpha *= Math.max(QUIET, player.hushed ?? 1);
    this.pieces.forEach((piece) => this.renderPiece(ctx, piece));
    if (this.shown) {
      this.hand = player.body.hand(clock);
      this.renderLine(ctx);
    }
    ctx.restore();
  }

  renderPiece(ctx, { x, y, vx, vy, angle, spin, flat, life, age, colors }) {
    const share = age / life;
    const far = (1 - Math.exp(-PIECES.slow * age)) / PIECES.slow;
    ctx.save();
    ctx.globalAlpha *= 1 - share ** 2;
    ChainLine.link(ctx, x + vx * far, y + vy * far, angle + spin * far, SIZE * (1 - share * 0.4), flat, colors);
    ctx.restore();
  }

  renderLine(ctx) {
    ctx.globalAlpha *= Easing.clamp01(this.age / APPEAR.time);
    const { pointAt, long } = this.line();
    const colors = this.colors();
    if (this.tight > 0.05) this.renderGlow(ctx, pointAt);
    ChainLine.along(ctx, pointAt, Math.max(6, Math.round((long * (1 + 0.12 * (1 - this.tight))) / SPACING)), SIZE, colors);
    this.renderClasp(ctx, pointAt, colors);
  }

  renderGlow(ctx, pointAt) {
    ctx.save();
    ctx.globalAlpha *= LATE.glow.opacity * this.tight;
    ctx.strokeStyle = LATE.glow.color;
    ctx.lineWidth = LATE.glow.wide;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let step = 0; step <= LATE.glow.steps; step++) {
      const { x, y } = pointAt(step / LATE.glow.steps);
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderClasp(ctx, pointAt, { color, ink }) {
    const [before, end] = [pointAt(0.97), pointAt(1)];
    const { long, wide, line } = CLASP;
    ctx.save();
    ctx.translate(end.x, end.y);
    ctx.rotate(Math.atan2(end.y - before.y, end.x - before.x));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(-3, 0);
      ctx.quadraticCurveTo(0, side * wide, long * 0.55, side * wide);
      ctx.lineTo(long, side * wide * 0.45);
    }
    for (const [shade, thick] of [[ink, line + 3.4], [color, line]]) {
      ctx.strokeStyle = shade;
      ctx.lineWidth = thick;
      ctx.stroke();
    }
    ctx.restore();
  }
}
