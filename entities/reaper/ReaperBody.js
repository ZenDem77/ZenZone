import { CONFIG } from '../../data/config.js';
import { REAPER_BODY } from '../../data/reaper/figure.js';
import { BloodDrops } from './BloodDrops.js';
import { ReaperFigure } from './ReaperFigure.js';
import { ReaperMotion } from './ReaperMotion.js';

export class ReaperBody {
  constructor(player) {
    this.player = player;
    this.motion = new ReaperMotion();
    this.figure = new ReaperFigure();
    this.drops = new BloodDrops();
    this.time = 0;
    this.lived = false;
    this.seenAt = null;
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
    this.drops.reset();
  }

  play(id, clock, facing) {
    this.motion.play(id, clock, facing);
  }

  arrive(id, angle) {
    this.figure.reset();
    if (this.motion.clock !== null) this.motion.play(id, this.motion.clock, angle);
  }

  dash(clock, angle) {
    this.motion.play('dash', clock, angle);
  }

  shown(clock) {
    const pose = this.motion.shown(clock, this.player.temper?.shaking ?? 0);
    const jolt = this.player.heavyVisual?.jolt?.() ?? 0;
    if (jolt === 0) return pose;
    const { lean, turn, pole } = REAPER_BODY.jolt;
    return { ...pose, leanX: pose.leanX - jolt * lean, turn: pose.turn + jolt * turn, pole: pose.pole + jolt * pole };
  }

  eye(clock) {
    const pose = this.shown(clock);
    const { x, y, angle } = this.figure.headFrame(this.figure.frame(this.player, pose, this.facing), pose, this.facing);
    const at = ReaperFigure.turn(REAPER_BODY.eye, angle);
    return { x: x + at.x, y: y + at.y };
  }

  state(clock) {
    const { player } = this;
    const { x, y } = player.moveInput;
    const dashing = player.isDashing(clock);
    const moving = x !== 0 || y !== 0;
    return {
      aim: player.aimAngle,
      move: dashing ? { ...player.dashDirection, speed: CONFIG.dash.speed } : { x, y, speed: moving ? player.moveSpeed(clock) : 0 },
      calm: clock - player.lastCombatAt > 2,
      charging: player.heavy.charging,
      guarding: player.inStance(clock),
      wild: player.isWild(clock),
    };
  }

  live(realDt, clock, wind) {
    this.lived = true;
    this.motion.advance(clock, this.state(clock));
    this.follow(realDt, clock, wind);
  }

  follow(realDt, clock, wind) {
    this.time += realDt;
    this.figure.update(realDt, this.player, this.shown(clock), this.facing, this.time, wind);
    this.drops.update(realDt, this.player.blood?.filled ?? 0);
  }

  pretend(clock) {
    const gap = this.seenAt === null ? 0 : clock - this.seenAt;
    this.seenAt = clock;
    this.motion.advance(clock, this.state(clock));
    this.follow(Math.min(0.1, Math.max(gap, 0)), clock);
  }

  sheathMouth() {
    const { x, y } = this.player;
    return { x, y };
  }

  get pageSide() {
    return Math.cos(this.facing) > 0 ? -1 : 1;
  }

  wildness(clock) {
    const { ultimate } = this.player;
    if (!this.player.isWild(clock)) return 0;
    const { last, flicker } = REAPER_BODY.wild;
    const left = ultimate.left(clock);
    return left > last ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(left * flicker));
  }

  render(ctx, clock, { flash = null, unarmed = false, still = false } = {}) {
    if (!this.lived) this.pretend(clock);
    const { player } = this;
    const wild = still ? 0 : this.wildness(clock);
    const { outline } = REAPER_BODY.wild;
    if (!still && !unarmed) this.drops.render(ctx, player, false, wild > 0);
    this.figure.render(ctx, player, this.shown(clock), this.facing, {
      unarmed,
      color: player.color,
      flash,
      wild,
      stain: player.heavyVisual?.soak ?? 0,
      mood: player.temper?.face ?? 0,
      time: this.time,
      outline: wild > 0 ? { color: outline.color, width: outline.width + Math.sin(this.time * outline.rate) * outline.size } : null,
      streak: player.isDashing(clock) ? Math.atan2(player.dashDirection.y, player.dashDirection.x) : null,
    });
    if (!still && !unarmed) this.drops.render(ctx, player, true, wild > 0);
  }

  renderGuard(ctx) {
    const { x, y, radius } = this.player;
    const { line, offset, opacity, color } = REAPER_BODY.guard;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.globalAlpha *= opacity;
    ctx.beginPath();
    ctx.arc(x, y, radius + offset, this.facing - 1.15, this.facing + 1.15);
    ctx.stroke();
    ctx.restore();
  }
}
