import { CONFIG } from '../data/config.js';
import { SlashTrail } from '../effects/SlashTrail.js';

const TAU = Math.PI * 2;
const DEGREES = Math.PI / 180;

export class Sword {
  constructor() {
    this.style = null;
    this.swing = null;
    this.heavySwing = null;
    this.parryActive = false;
    this.parryChangedAt = -Infinity;
    this.parryBlendFrom = 0;
    this.flashUntil = -Infinity;
  }

  get settings() {
    return this.style ?? CONFIG.classAttacks.melee.sword;
  }

  wear(style) {
    if (!style) {
      this.style = null;
      return;
    }
    const { trail, blade, ...parts } = style;
    const base = CONFIG.classAttacks.melee.sword;
    const worn = Object.fromEntries(Object.entries(parts).map(([key, value]) => [key, { ...base[key], ...value }]));
    this.style = {
      ...base,
      ...worn,
      blade: { ...base.blade, ...blade, fuller: { ...base.blade.fuller, ...blade.fuller } },
      trail: { ...base.trail, colors: trail },
    };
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

  bladeBase(player) {
    const { hand, blade } = this.settings;
    return (hand.distance + blade.start) * player.radius;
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

  render(ctx, player, clock) {
    const pose = this.pose(player, clock);
    const r = player.radius;
    const flashing = clock < this.flashUntil;
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.angle);
    ctx.lineJoin = 'round';
    this.renderBlade(ctx, r, player, flashing, pose.strike);
    this.renderGuard(ctx, r, flashing);
    this.renderGrip(ctx, r, flashing);
    this.renderPommel(ctx, r, flashing);
    this.renderHand(ctx, r, player, flashing);
    ctx.restore();
  }

  fillAndOutline(ctx, color, flashing) {
    const { outline, parry } = this.settings;
    ctx.fillStyle = flashing ? parry.flashColor : color;
    ctx.fill();
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
  }

  bladePath(ctx, r, player) {
    const { blade } = this.settings;
    const start = blade.start * r;
    const length = this.bladeLength(player);
    if (blade.profile) return this.profilePath(ctx, r, blade.profile, start, length);
    const half = (blade.width * r) / 2;
    const straightEnd = start + length * blade.straightShare;
    ctx.beginPath();
    ctx.moveTo(start, -half);
    ctx.lineTo(straightEnd, -half);
    ctx.lineTo(start + length, 0);
    ctx.lineTo(straightEnd, half);
    ctx.lineTo(start, half);
    ctx.closePath();
    return { start, length, half };
  }

  profilePath(ctx, r, profile, start, length) {
    ctx.beginPath();
    profile.forEach(([along, upper]) => ctx.lineTo(start + length * along, -upper * r));
    [...profile].reverse().forEach(([along, upper, lower = upper]) => ctx.lineTo(start + length * along, lower * r));
    ctx.closePath();
    return { start, length, half: Math.max(...profile.flatMap(([, ...halves]) => halves)) * r };
  }

  renderBlade(ctx, r, player, flashing, strike) {
    const { blade, outline, gleam, parry } = this.settings;
    const { start, length, half } = this.bladePath(ctx, r, player);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = flashing ? parry.flashColor : blade.lowerColor;
    ctx.fillRect(start, 0, length, half);
    ctx.fillStyle = flashing ? parry.flashColor : blade.upperColor;
    ctx.fillRect(start, -half, length, half);
    ctx.strokeStyle = blade.fuller.color;
    ctx.lineWidth = blade.fuller.width;
    ctx.beginPath();
    ctx.moveTo(start + length * blade.fuller.from, 0);
    ctx.lineTo(start + length * blade.fuller.to, 0);
    ctx.stroke();
    if (strike !== null && strike !== undefined) {
      const x = start + length * strike;
      const lean = Math.tan(gleam.slantDegrees * DEGREES) * half;
      ctx.globalAlpha = gleam.opacity;
      ctx.strokeStyle = gleam.color;
      ctx.lineWidth = gleam.width;
      ctx.beginPath();
      ctx.moveTo(x - lean, half);
      ctx.lineTo(x + lean, -half);
      ctx.stroke();
    }
    ctx.restore();
    this.bladePath(ctx, r, player);
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
  }

  renderGuard(ctx, r, flashing) {
    const { guard } = this.settings;
    const depth = (guard.end - guard.start) * r;
    const width = guard.width * r;
    ctx.beginPath();
    ctx.roundRect(guard.start * r, -width / 2, depth, width, guard.cornerRadius * r);
    this.fillAndOutline(ctx, guard.color, flashing);
  }

  renderGrip(ctx, r, flashing) {
    const { grip } = this.settings;
    const length = grip.length * r;
    const half = (grip.width * r) / 2;
    ctx.beginPath();
    ctx.rect(0, -half, length, half * 2);
    this.fillAndOutline(ctx, grip.color, flashing);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = grip.wrapColor;
    ctx.lineWidth = grip.wrapWidth;
    const slant = grip.wrapSlant * r;
    for (let i = 1; i <= grip.wraps; i++) {
      const x = (length * i) / (grip.wraps + 1);
      ctx.beginPath();
      ctx.moveTo(x - slant, half);
      ctx.lineTo(x + slant, -half);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderPommel(ctx, r, flashing) {
    const { pommel } = this.settings;
    ctx.beginPath();
    ctx.arc(-pommel.offset * r, 0, pommel.radius * r, 0, TAU);
    this.fillAndOutline(ctx, pommel.color, flashing);
  }

  renderHand(ctx, r, player, flashing) {
    const { hand } = this.settings;
    ctx.beginPath();
    ctx.arc(0, 0, hand.radius * r, 0, TAU);
    this.fillAndOutline(ctx, hand.color ?? player.color, flashing);
  }

  renderArea(ctx, player, clock) {
    const { showSwingArea, area } = this.settings;
    if (!showSwingArea || !this.swing) return;
    const { sweepDuration } = CONFIG.classAttacks.melee;
    const elapsed = clock - this.swing.startedAt;
    if (elapsed > sweepDuration + area.fade) return;
    const fade = elapsed <= sweepDuration ? 1 : 1 - (elapsed - sweepDuration) / area.fade;
    const { fromAngle, toAngle } = this.swing;
    ctx.save();
    ctx.fillStyle = player.accent;
    ctx.strokeStyle = player.accent;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.arc(player.x, player.y, player.reach, Math.min(fromAngle, toAngle), Math.max(fromAngle, toAngle));
    ctx.closePath();
    ctx.globalAlpha = area.fillOpacity * fade;
    ctx.fill();
    ctx.globalAlpha = area.edgeOpacity * fade;
    ctx.lineWidth = area.edgeWidth;
    ctx.stroke();
    ctx.restore();
  }

  renderTrail(ctx, player, clock) {
    if (this.heavySwing) {
      this.renderHeavyTrail(ctx, player, clock);
      return;
    }
    const phases = this.phases(clock);
    if (!phases || phases.elapsed <= 0) return;
    const { trail } = this.settings;
    const { elapsed, strike } = phases;
    if (elapsed > strike + trail.fade) return;
    const fade = elapsed <= strike ? 0 : (elapsed - strike) / trail.fade;
    const head = elapsed <= strike ? this.swingAngle(player, clock).angle : this.swing.toAngle;
    SlashTrail.render(ctx, player, this.bladeBase(player), player.reach, this.swing.fromAngle, head, trail, {
      colors: trail.colors,
      opacity: trail.opacity,
      fade,
    });
  }

  renderHeavyTrail(ctx, player, clock) {
    const { trail: heavyTrail, strike } = this.heavySwing.settings;
    const { trail } = this.settings;
    const elapsed = this.heavyElapsed(clock);
    if (elapsed <= 0 || elapsed > strike + heavyTrail.fade) return;
    const fade = elapsed <= strike ? 0 : (elapsed - strike) / heavyTrail.fade;
    const { from, to } = this.heavyArc();
    const head = elapsed <= strike ? from + (to - from) * (elapsed / strike) ** 3 : to;
    SlashTrail.render(ctx, player, this.bladeBase(player), player.reach, from, head, trail, {
      colors: this.style ? trail.colors : heavyTrail.colors,
      opacity: heavyTrail.opacity,
      fade,
    });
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
