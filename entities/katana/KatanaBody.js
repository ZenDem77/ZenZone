import { CONFIG } from '../../data/config.js';
import { KATANA_BODY } from '../../data/katana/figure.js';
import { MOON } from '../../data/katana/moon.js';
import { KATANA_SENSES } from '../../data/katana/senses.js';
import { KatanaFigure } from './KatanaFigure.js';
import { KatanaPose } from './KatanaPose.js';
import { KatanaMotion } from './KatanaMotion.js';
import { LightThreads } from './LightThreads.js';
import { MoonGauge } from './MoonGauge.js';
import { PetalPair } from './PetalPair.js';

const TAU = Math.PI * 2;

export class KatanaBody {
  constructor(player) {
    this.player = player;
    this.motion = new KatanaMotion();
    this.figure = new KatanaFigure();
    this.gauge = new MoonGauge();
    this.threads = new LightThreads();
    this.petals = new PetalPair();
    this.time = 0;
    this.extra = 0;
    this.lived = false;
    this.seenAt = null;
    this.glintAt = -Infinity;
    this.lightAt = -Infinity;
    this.nudgedAt = -Infinity;
    this.leaning = null;
  }

  get facing() {
    return this.motion.facing ?? this.player.aimAngle;
  }

  wear(id) {
    this.figure.wear(id);
  }

  reset() {
    this.motion.reset();
    this.figure.reset();
    this.gauge.reset();
    this.threads.reset();
    this.petals.reset();
    this.nudgedAt = -Infinity;
    this.leaning = null;
  }

  nudge() {
    this.nudgedAt = this.time;
  }

  lean({ x, y }) {
    this.leaning = { x, y, at: this.time };
  }

  get thumb() {
    const { out, open, hold, close } = KATANA_SENSES.zanshin.push;
    const age = this.time - this.nudgedAt;
    if (age >= open + hold + close) return 0;
    if (age < open) return out * Math.sin((age / open) * Math.PI * 0.62) / Math.sin(Math.PI * 0.62);
    return out * (1 - Math.max(0, (age - open - hold) / close) ** 2);
  }

  shown(clock) {
    const pose = this.motion.shown(this.now(clock));
    const { thumb, leaning } = this;
    if (thumb > 0 && pose.free <= 0.5) pose.out = Math.min(1, pose.out + thumb);
    if (!leaning) return pose;
    const { lean, turn, rate, damp } = KATANA_SENSES.petal.sway;
    const age = this.time - leaning.at;
    const swing = Math.exp(-damp * age) * Math.sin(rate * age) * 1.6;
    const along = leaning.x * Math.cos(this.facing) + leaning.y * Math.sin(this.facing);
    const across = leaning.y * Math.cos(this.facing) - leaning.x * Math.sin(this.facing);
    return { ...pose, leanX: pose.leanX + along * lean * swing, leanY: pose.leanY + across * lean * swing, turn: pose.turn + Math.sign(across || 1) * turn * swing };
  }

  now(clock) {
    return clock + this.extra;
  }

  play(id, clock, facing) {
    this.motion.play(id, this.now(clock), facing);
  }

  rest() {
    this.motion.rest();
  }

  stage(id) {
    if (this.motion.clock !== null) this.motion.play(id, this.motion.clock, this.player.aimAngle);
  }

  arrive(id, angle) {
    this.figure.reset();
    if (this.motion.clock !== null) this.motion.play(id, this.motion.clock, angle);
  }

  dash(clock, angle) {
    this.motion.dash(this.now(clock), angle);
  }

  sheathed(clock) {
    return this.motion.sheathed(this.now(clock));
  }

  state(clock) {
    const { player } = this;
    const { x, y } = player.moveInput;
    const dashing = player.isDashing(clock);
    const moving = x !== 0 || y !== 0;
    return {
      aim: player.aimAngle,
      move: dashing ? { ...player.dashDirection, speed: CONFIG.dash.speed } : { x, y, speed: moving ? player.moveSpeed(clock) : 0 },
      dash: dashing ? Math.atan2(player.dashDirection.y, player.dashDirection.x) : null,
      calm: clock - player.lastCombatAt > KATANA_BODY.calm,
      charging: player.heavy.charging,
      phase: player.heavy.steps(clock),
      guarding: player.inStance(clock),
    };
  }

  live(realDt, clock, wind, staged = false) {
    this.lived = true;
    if (staged) this.extra += realDt;
    const state = this.state(clock);
    this.motion.advance(this.now(clock), staged ? { ...state, charging: false, guarding: false } : state);
    this.follow(realDt, clock, wind);
  }

  follow(realDt, clock, wind) {
    const { player } = this;
    this.time += realDt;
    if (this.leaning && this.time - this.leaning.at > 1) this.leaning = null;
    this.figure.update(realDt, player, this.shown(clock), this.facing, this.time, wind);
    this.followThreads(realDt);
    this.gauge.update(realDt, { x: player.x, y: player.y, angle: this.facing, sheath: this.sheathSide(), charging: player.heavy.charging, lit: player.moonShown(clock) });
    this.petals.update(realDt, this.gauge, player.petal?.left ?? 0);
  }

  pretend(clock) {
    const gap = this.seenAt === null ? 0 : clock - this.seenAt;
    this.seenAt = clock;
    this.motion.advance(this.now(clock), this.state(clock));
    this.follow(Math.min(0.1, Math.max(gap, 0)), clock);
  }

  sheathSide() {
    const { sayaX, sayaY, sayaAngle } = KatanaPose.named('home');
    const { length } = this.figure.settings.blade.sheath;
    return this.facing + Math.atan2(sayaY + Math.sin(sayaAngle) * length * 0.55, sayaX + Math.cos(sayaAngle) * length * 0.55);
  }

  sheathMouth() {
    const { x, y } = this.figure.mouthOf(this.player, this.motion.pose, this.facing);
    return { x, y };
  }

  get pageSide() {
    return Math.cos(this.sheathSide()) > 0 ? 1 : -1;
  }

  followThreads(realDt) {
    const { player, figure, motion, facing } = this;
    const { length, handle } = figure.settings.blade;
    const end = figure.along(player, motion.pose, facing, -handle.length / length);
    this.threads.update(realDt, player.passive?.threads ?? 0, end, Math.atan2(end.y - player.y, end.x - player.x), this.time);
  }

  glint() {
    this.glintAt = this.time;
  }

  shine() {
    this.lightAt = this.time;
  }

  get glintShare() {
    const share = (this.time - this.glintAt) / KATANA_BODY.glint;
    return share >= 0 && share < 1 ? share : null;
  }

  get light() {
    const age = (this.time - this.lightAt) / KATANA_BODY.shine;
    const flare = age >= 0 && age < 1 ? (1 - age) ** 2 : 0;
    if (!this.player.moon.full) return flare;
    const { base, pulse, beat } = MOON.light.blade;
    return Math.max(flare, base + pulse * Math.sin(this.time * beat));
  }

  render(ctx, clock, { flash = null, showsMoon = true, unarmed = false } = {}) {
    if (!this.lived) this.pretend(clock);
    const { player } = this;
    this.figure.render(ctx, player, this.shown(clock), this.facing, {
      unarmed,
      color: player.color,
      flash,
      glint: this.glintShare,
      light: this.light,
      lag: this.motion.lag,
      time: this.time,
      streak: player.isDashing(clock) ? Math.atan2(player.dashDirection.y, player.dashDirection.x) : null,
      moon: showsMoon ? (target) => this.renderMoon(target) : null,
    });
    if (showsMoon) this.threads.render(ctx);
  }

  renderMoon(ctx) {
    this.gauge.render(ctx, { full: this.player.moon.full });
    this.petals.render(ctx);
  }

  renderGuard(ctx, clock, { line, offset, opacity, shine }) {
    const { x, y, radius } = this.player;
    const turn = clock * 5;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = line;
    ctx.globalAlpha *= opacity;
    ctx.beginPath();
    ctx.arc(0, 0, radius + offset, this.facing - 1.15, this.facing + 1.15);
    ctx.stroke();
    ctx.globalAlpha *= shine;
    ctx.beginPath();
    ctx.arc(0, 0, radius + offset + 5, turn % TAU, (turn % TAU) + 0.7);
    ctx.stroke();
    ctx.restore();
  }
}
