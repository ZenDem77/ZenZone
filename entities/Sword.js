import { CONFIG } from '../data/config.js';

const TAU = Math.PI * 2;
const DEGREES = Math.PI / 180;

export class Sword {
  constructor() {
    this.swing = null;
    this.heavySwing = null;
    this.parryActive = false;
    this.parryChangedAt = -Infinity;
    this.parryBlendFrom = 0;
    this.flashUntil = -Infinity;
  }

  get settings() {
    return CONFIG.classAttacks.melee.sword;
  }

  startSwing(clock, fromAngle, toAngle, cycle) {
    this.swing = { startedAt: clock, fromAngle, toAngle, cycle };
    this.heavySwing = null;
  }

  startHeavy(clock, settings, dashDuration, angle, side) {
    this.swing = null;
    this.heavySwing = { startedAt: clock, settings, dashDuration, angle, side };
  }

  cancelHeavy() {
    this.heavySwing = null;
  }

  heavyArc() {
    const { angle, side, settings } = this.heavySwing;
    const half = (settings.arcDegrees * DEGREES) / 2;
    return { from: angle - half * side, to: angle + half * side };
  }

  heavyElapsed(clock) {
    return clock - this.heavySwing.startedAt - this.heavySwing.dashDuration;
  }

  heavyAngle(player, clock) {
    if (!this.heavySwing) return null;
    const { settings, dashDuration, angle, side, startedAt } = this.heavySwing;
    const { from, to } = this.heavyArc();
    const t = clock - startedAt;
    if (t < dashDuration) {
      const windStart = dashDuration * (1 - settings.windShare);
      if (t < windStart) return { angle, idle: 0 };
      return { angle: angle + (from - angle) * this.easeInOut((t - windStart) / (dashDuration - windStart)), idle: 0 };
    }
    let elapsed = t - dashDuration;
    if (elapsed < settings.strike) {
      const progress = elapsed / settings.strike;
      return { angle: from + (to - from) * progress ** 3, idle: 0, strike: progress };
    }
    elapsed -= settings.strike;
    if (elapsed < settings.follow) return { angle: to + side * settings.overshootDegrees * DEGREES * this.easeOut(elapsed / settings.follow), idle: 0 };
    elapsed -= settings.follow;
    if (elapsed < settings.settle) {
      const restAngle = player.aimAngle + this.halfArc() * player.sweepSide;
      return this.settleAngle(to, restAngle, side, elapsed / settings.settle, settings);
    }
    return null;
  }

  settleAngle(toAngle, restAngle, direction, progress, settings) {
    const { overshootDegrees, bounceDegrees, bounceShare } = settings;
    let offset;
    if (progress < bounceShare) {
      const amount = this.easeOut(progress / bounceShare);
      offset = overshootDegrees + (-bounceDegrees - overshootDegrees) * amount;
    } else {
      offset = -bounceDegrees * (1 - this.easeInOut((progress - bounceShare) / (1 - bounceShare)));
    }
    const base = this.lerpAngle(toAngle, restAngle, this.easeInOut(progress));
    return { angle: base + direction * offset * DEGREES, idle: progress };
  }

  update(clock, parryActive) {
    if (parryActive === this.parryActive) return;
    this.parryBlendFrom = this.parryBlend(clock);
    this.parryActive = parryActive;
    this.parryChangedAt = clock;
  }

  flash(clock) {
    this.flashUntil = clock + this.settings.parry.flashDuration;
  }

  parryBlend(clock) {
    const step = Math.max(0, clock - this.parryChangedAt) / this.settings.parry.easeIn;
    return this.parryActive ? Math.min(1, this.parryBlendFrom + step) : Math.max(0, this.parryBlendFrom - step);
  }

  bladeLength(player) {
    const { hand, blade } = this.settings;
    return player.reach - hand.distance * player.radius - blade.start * player.radius;
  }

  phases(clock) {
    if (!this.swing) return null;
    const { strikeShare, followShare, settleShare } = this.settings.swing;
    const { cycle, startedAt } = this.swing;
    const strike = strikeShare * cycle;
    const follow = followShare * cycle;
    const settle = settleShare * cycle;
    const damageMoment = CONFIG.classAttacks.melee.sweepDuration / 2;
    const strikeStart = damageMoment - strike * Math.cbrt(0.5);
    const elapsed = clock - startedAt - strikeStart;
    return { elapsed, strike, follow, settle };
  }

  swingAngle(player, clock) {
    const heavy = this.heavyAngle(player, clock);
    if (heavy) return heavy;
    const restAngle = player.aimAngle + this.halfArc() * player.sweepSide;
    const phases = this.phases(clock);
    if (!phases) return { angle: restAngle, idle: 1 };
    const { elapsed, strike, follow, settle } = phases;
    const { fromAngle, toAngle } = this.swing;
    const { overshootDegrees } = this.settings.swing;
    const direction = Math.sign(toAngle - fromAngle) || 1;
    if (elapsed < 0) return { angle: fromAngle, idle: 0, strike: 0 };
    if (elapsed < strike) return { angle: fromAngle + (toAngle - fromAngle) * (elapsed / strike) ** 3, idle: 0, strike: elapsed / strike };
    if (elapsed < strike + follow) {
      const progress = (elapsed - strike) / follow;
      return { angle: toAngle + direction * overshootDegrees * DEGREES * this.easeOut(progress), idle: 0 };
    }
    if (elapsed < strike + follow + settle) {
      return this.settleAngle(toAngle, restAngle, direction, (elapsed - strike - follow) / settle, this.settings.swing);
    }
    return { angle: restAngle, idle: 1 };
  }

  pose(player, clock) {
    const { hand, idle, parry } = this.settings;
    const swing = this.swingAngle(player, clock);
    const sway = idle.swayDegrees * DEGREES * Math.sin(clock * idle.swayFrequency * TAU) * swing.idle;
    const bob = idle.bobAmplitude * Math.sin(clock * idle.bobFrequency * TAU) * swing.idle;
    const swingAngle = swing.angle + sway;
    const swingPose = {
      x: player.x + Math.cos(swingAngle) * hand.distance * player.radius,
      y: player.y + Math.sin(swingAngle) * hand.distance * player.radius + bob,
      angle: swingAngle,
    };
    const blend = this.easeOut(this.parryBlend(clock));
    const result = { ...swingPose, strike: swing.strike ?? null };
    if (blend <= 0) return result;
    const guardAngle = player.aimAngle + Math.PI / 2;
    const middle = this.middleOffset(player);
    const front = {
      x: player.x + Math.cos(player.aimAngle) * parry.distance * player.radius,
      y: player.y + Math.sin(player.aimAngle) * parry.distance * player.radius,
    };
    const parryPose = {
      x: front.x - Math.cos(guardAngle) * middle,
      y: front.y - Math.sin(guardAngle) * middle,
      angle: guardAngle,
    };
    return {
      x: swingPose.x + (parryPose.x - swingPose.x) * blend,
      y: swingPose.y + (parryPose.y - swingPose.y) * blend,
      angle: this.lerpAngle(swingPose.angle, parryPose.angle, blend),
      strike: null,
    };
  }

  middleOffset(player) {
    const { pommel, blade } = this.settings;
    const back = -(pommel.offset + pommel.radius) * player.radius;
    const tip = (blade.start * player.radius) + this.bladeLength(player);
    return (back + tip) / 2;
  }

  center(player, clock) {
    const pose = this.pose(player, clock);
    const middle = this.middleOffset(player);
    return { x: pose.x + Math.cos(pose.angle) * middle, y: pose.y + Math.sin(pose.angle) * middle };
  }

  halfArc() {
    return (CONFIG.classAttacks.melee.arcDegrees * DEGREES) / 2;
  }

  lerpAngle(from, to, amount) {
    const difference = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return from + difference * amount;
  }

  easeOut(t) {
    return 1 - (1 - t) ** 3;
  }

  easeInOut(t) {
    return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  }
}
