import { CONFIG } from '../../data/config.js';
import { DAGGER_HEAVY_ART } from '../../data/dagger/effects.js';
import { DAGGER_BODY } from '../../data/dagger/figure.js';
import { DAGGER_TEMPO } from '../../data/dagger/motion.js';
import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { BoltArt } from '../../effects/dagger/BoltArt.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { Comfort } from '../../systems/Comfort.js';
import { DaggerFigure } from './DaggerFigure.js';
import { DaggerMotion } from './DaggerMotion.js';
import { DaggerPose } from './DaggerPose.js';
import { IdleSpark } from './IdleSpark.js';

const { climb: CLIMB, flare: FLARE } = DAGGER_HEAVY_ART;

export class DaggerBody {
  constructor(player) {
    this.player = player;
    this.motion = new DaggerMotion();
    this.figure = new DaggerFigure();
    this.idle = new IdleSpark(this.figure.settings.idle);
    this.bolts = [];
    this.climbing = [];
    this.flare = 0;
    this.time = 0;
    this.flame = 0;
    this.open = 0;
    this.lived = false;
    this.seenAt = null;
    this.acted = null;
  }

  get facing() {
    return this.acted?.facing ?? this.motion.facing ?? this.player.aimAngle;
  }

  wear(id) {
    this.figure.wear(id);
    this.idle = new IdleSpark(this.figure.settings.idle);
  }

  reset() {
    this.motion.reset();
    this.figure.reset();
    this.bolts = [];
    this.climbing = [];
    this.flare = 0;
    this.open = 0;
    this.acted = null;
  }

  act(acted) {
    if (!acted && this.acted) this.motion.settle(this.acted);
    this.acted = acted;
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
    const { player } = this;
    if (!player.alive) return { ...DaggerPose.named('fallen'), look: 0, pace: 0 };
    if (this.acted) return { ...this.acted.pose, look: this.acted.look ?? 0, pace: 0 };
    const moving = this.motion.shown(clock);
    const pose = player.thrown?.shown > 0 ? { ...moving, out: 1 } : moving;
    const jolt = player.heavyVisual?.jolt?.() ?? 0;
    if (jolt === 0) return pose;
    const { lean, turn, blade } = DAGGER_BODY.jolt;
    return { ...pose, leanX: pose.leanX - jolt * lean, turn: pose.turn + jolt * turn, rightBlade: pose.rightBlade + jolt * blade, leftBlade: pose.leftBlade - jolt * blade };
  }

  look(clock) {
    const pose = this.shown(clock);
    return this.figure.headFrame(this.figure.frame(this.player, pose, this.facing), pose, this.facing);
  }

  eye(clock) {
    const { x, y, angle } = this.look(clock);
    const at = DaggerFigure.turn(DAGGER_BODY.eye, angle);
    return { x: x + at.x, y: y + at.y };
  }

  hand(clock, side = 'right') {
    const pose = this.shown(clock);
    const center = this.figure.frame(this.player, pose, this.facing);
    const at = DaggerFigure.turn({ x: pose[`${side}X`], y: pose[`${side}Y`] }, this.facing);
    return { x: center.x + at.x, y: center.y + at.y };
  }

  joints(clock) {
    const pose = this.shown(clock);
    const { player, facing } = this;
    const center = this.figure.frame(player, pose, facing);
    const at = (from, x, y) => {
      const turned = DaggerFigure.turn({ x, y }, facing);
      return { x: from.x + turned.x, y: from.y + turned.y };
    };
    const { length } = this.figure.settings.blade;
    const tip = (side) => at(center, pose[`${side}X`] + Math.cos(pose[`${side}Blade`]) * length, pose[`${side}Y`] + Math.sin(pose[`${side}Blade`]) * length);
    return {
      body: { x: center.x, y: center.y },
      head: this.figure.headFrame(center, pose, facing),
      right: at(center, pose.rightX, pose.rightY),
      left: at(center, pose.leftX, pose.leftY),
      tipR: tip('right'),
      tipL: tip('left'),
      footR: at(player, pose.footRX, pose.footRY),
      footL: at(player, pose.footLX, pose.footLY),
    };
  }

  get wired() {
    return Boolean(this.player.liveWire?.active);
  }

  held(clock) {
    const { player } = this;
    if (player.rush && !player.rush.still) return 'flash';
    if (player.heavy.charging) return 'charge';
    if (player.inStance(clock)) return 'guard';
    if (this.wired && (player.moveInput.x !== 0 || player.moveInput.y !== 0)) return 'sprint';
    return player.domain ? 'domain' : null;
  }

  state(clock) {
    const { player } = this;
    const still = player.domain !== null;
    const { x, y } = still ? { x: 0, y: 0 } : player.moveInput;
    const dashing = player.isDashing(clock);
    const moving = x !== 0 || y !== 0;
    const pace = moving ? player.moveSpeed(clock) : 0;
    return {
      aim: this.wired && moving ? Math.atan2(y, x) : player.aimAngle,
      move: dashing ? { ...player.dashDirection, speed: CONFIG.dash.speed } : { x, y, speed: this.wired ? Math.min(DAGGER_WIRE_ART.pace, pace) : pace },
      calm: clock - player.lastCombatAt > DAGGER_TEMPO.calm,
      held: this.held(clock),
    };
  }

  live(realDt, clock, wind) {
    this.lived = true;
    this.motion.advance(clock, this.state(clock));
    this.follow(realDt, clock, wind);
  }

  follow(realDt, clock, wind) {
    const { player } = this;
    this.time += realDt;
    this.flame += ((player.current?.share ?? 0) - this.flame) * (1 - Math.exp(-DAGGER_BODY.hair.follow * 1.6 * realDt));
    const { rate, least } = DAGGER_BODY.open;
    const goal = this.acted?.open ?? (player.domain ? 1 : 0);
    this.open += (goal - this.open) * (1 - Math.exp(-rate * realDt));
    if (goal === 0 && this.open < least) this.open = 0;
    this.figure.update(realDt, player, this.shown(clock), this.facing, this.time, wind);
    this.updateBolts(realDt, clock);
  }

  climb(level) {
    const { count, parts, gap, pace, size, back, past, apart } = CLIMB;
    const { length } = this.figure.settings.blade;
    const step = (length + back + past) / parts;
    this.flare = Math.max(this.flare, FLARE.levels[level]);
    this.climbing = ['right', 'left'].flatMap((side) => Array.from({ length: count[level] * parts }, (_, index) => {
      const part = index % parts;
      const beside = (Math.floor(index / parts) - (count[level] - 1) / 2) * apart;
      const bolt = BoltArt.strike({ x: part * step - back, y: beside }, { x: (part + 1) * step - back, y: beside }, { seed: DaggerArt.seed(), size: size[level] });
      return { side, bolt, wait: part * gap, pace: pace[level] };
    }));
  }

  updateClimb(realDt) {
    this.flare = Math.max(0, this.flare - realDt / FLARE.life);
    this.climbing.forEach((climber) => {
      climber.wait -= realDt;
      if (climber.wait < 0) BoltArt.pass(climber.bolt, realDt * climber.pace);
    });
    this.climbing = this.climbing.filter(({ bolt }) => !BoltArt.gone(bolt));
  }

  updateBolts(realDt, clock) {
    this.updateClimb(realDt);
    this.bolts.forEach((bolt) => BoltArt.pass(bolt, realDt));
    this.bolts = this.bolts.filter((bolt) => !BoltArt.gone(bolt));
    const quiet = !Comfort.reduceFlashes && this.motion.action === null && this.held(clock) === null;
    if (this.idle.strikes(realDt, quiet)) this.spark(this.idle.place(), clock);
  }

  spark({ from, to, seed, size = 1 }, clock) {
    const { facing, figure } = this;
    const center = figure.frame(this.player, this.shown(clock), facing);
    this.bolts.push(BoltArt.along((share) => {
      const { x, y } = figure.chain.pointAt(from + (to - from) * share);
      return DaggerFigure.turn({ x: x - center.x, y: y - center.y }, -facing);
    }, { seed, size }));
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

  get share() {
    return this.player.current?.full ? 1 : Math.min(0.99, this.flame);
  }

  render(ctx, clock, { flash = null, unarmed = false, still = false } = {}) {
    if (!this.lived) this.pretend(clock);
    const { player } = this;
    ctx.save();
    this.figure.render(ctx, player, this.shown(clock), this.facing, {
      unarmed,
      flash,
      color: player.color,
      share: this.share,
      time: this.time,
      open: still ? 0 : this.open,
      bolts: still ? [] : this.bolts,
      climbing: still ? [] : this.climbing,
      flare: still ? 0 : Math.sin(Math.min(1, this.flare * 1.4) * Math.PI / 2) * FLARE.grow + (player.liveWire?.aura.rise ?? 0),
      wired: !still && this.wired,
      strength: player.hushed ?? 1,
      streak: player.isDashing(clock) ? Math.atan2(player.dashDirection.y, player.dashDirection.x) : null,
    });
    ctx.restore();
  }
}
