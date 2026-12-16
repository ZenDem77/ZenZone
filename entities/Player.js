import { CONFIG } from '../data/config.js';

export class Player {
  constructor(classDef, x, y) {
    this.classDef = classDef;
    this.x = x;
    this.y = y;
    this.radius = CONFIG.player.radius;
    this.level = 1;
    this.levelCap = CONFIG.difficulty.levels[0].levelCap;
    this.statPoints = {};
    this.checkpoint = { level: 1, statPoints: {}, unspentPoints: 0 };
    this.aimAngle = 0;
    this.nextAttackAt = -Infinity;

    this.dashCharges = CONFIG.dash.charges;
    this.dashCooldownEndsAt = null;
    this.dashEndsAt = -Infinity;
    this.dashDirection = { x: 0, y: 0 };
    this.dashTrail = [];
    this.dashOrigin = { x, y };
    this.lastDashAt = -Infinity;
    this.invincibleUntil = -Infinity;
    this.guardUntil = -Infinity;
    this.forcedMove = null;
    this.squash = null;
    this.moveInput = { x: 0, y: 0 };

    this.exp = 0;
    this.unspentPoints = 0;
    this.hp = this.maxHp;
    this.hitFlashUntil = -Infinity;
    this.staggeredUntil = -Infinity;
    this.staggerDuration = 0;
    this.staggerEndPending = false;

    this.skillActiveUntil = null;
    this.whiffUntil = -Infinity;
    this.skillReadyAt = -Infinity;
    this.feedback = null;
  }

  get skillConfig() {
    return this.classDef.skill;
  }

  get maxHp() {
    return this.stat('maxHp');
  }

  get alive() {
    return this.hp > 0;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  takeDamage(amount, clock) {
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashUntil = clock + CONFIG.combat.hitFlashDuration;
  }

  applyStagger(clock, duration) {
    this.staggeredUntil = clock + duration;
    this.staggerDuration = duration;
    this.staggerEndPending = true;
  }

  applyKnockback(direction, clock, impact) {
    this.startForcedMove(clock, direction, CONFIG.combat.knockback, { knockback: true, impact, launched: false, nextDustAt: CONFIG.combat.knockback.dust.spacing });
  }

  updateKnockback(move, world) {
    const { knockback } = CONFIG.combat;
    const angle = Math.atan2(move.direction.y, move.direction.x);
    if (!move.launched) {
      move.launched = true;
      this.squash = { startedAt: move.startedAt, angle, settings: { ...knockback.stretch, hold: Infinity } };
      world.effects.fanSparks(this.x, this.y, angle, CONFIG.theme.telegraph.gold, knockback.sparks);
    }
    move.impact.addScrapePoint(this.x, this.y);
    while (move.traveled >= move.nextDustAt - CONFIG.loop.timeEpsilon) {
      const point = this.pointAlong(move, move.nextDustAt);
      world.effects.fanSparks(point.x, point.y, angle + Math.PI, knockback.dust.color, knockback.dust);
      move.nextDustAt += knockback.dust.spacing;
    }
  }

  landKnockback(move, blocked, clock, world) {
    const { stretch } = CONFIG.combat.knockback;
    if (this.squash) this.squash = { ...this.squash, startedAt: clock, settings: { ...stretch, hold: 0 } };
    if (blocked) world.playWallSlam(this, move.direction);
  }

  updateStaggerEnd(clock, world) {
    if (!this.staggerEndPending || this.isStaggered(clock)) return;
    this.staggerEndPending = false;
    const invincibility = CONFIG.combat.postStaggerInvincibility;
    if (invincibility > 0) this.guard(clock, invincibility);
    const { pulse } = CONFIG.combat.staggerIndicator;
    world.effects.ring(this.x, this.y, pulse.color, pulse);
  }

  isStaggered(clock) {
    return clock < this.staggeredUntil - CONFIG.loop.timeEpsilon;
  }

  stat(key) {
    const { base, perPoint } = this.classDef.stats[key];
    return base + perPoint * (this.statPoints[key] ?? 0);
  }

  isDashing(clock) {
    return clock < this.dashEndsAt - CONFIG.loop.timeEpsilon;
  }

  isInvincible(clock) {
    return clock < Math.max(this.invincibleUntil, this.guardUntil) - CONFIG.loop.timeEpsilon;
  }

  isDashInvincible(clock) {
    return clock < this.invincibleUntil - CONFIG.loop.timeEpsilon;
  }

  guard(clock, duration) {
    this.guardUntil = Math.max(this.guardUntil, clock + duration);
  }

  isWhiffing(clock) {
    return clock < this.whiffUntil - CONFIG.loop.timeEpsilon;
  }

  isSkillActive(clock) {
    return this.skillActiveUntil !== null && clock <= this.skillActiveUntil + CONFIG.loop.timeEpsilon;
  }

  canUseSkill(clock) {
    return this.skillActiveUntil === null
      && !this.isWhiffing(clock)
      && clock >= this.skillReadyAt - CONFIG.loop.timeEpsilon;
  }

  useSkill(press) {
    this.skillActiveUntil = press.time + this.skillConfig.activeDuration;
  }

  expireSkill(clock) {
    if (this.skillActiveUntil === null || this.isSkillActive(clock)) return;
    this.whiffUntil = this.skillActiveUntil + this.skillConfig.whiffRecovery;
    this.showFeedback('Whiff', CONFIG.theme.whiff, this.skillActiveUntil);
    this.skillActiveUntil = null;
  }

  tryDefend(attacker, clock, world) {
    if (!this.isSkillActive(clock) || this.isStaggered(clock)) return false;
    this.skillActiveUntil = null;
    this.skillReadyAt = clock + this.skillConfig.cooldown;
    this.refundDash(CONFIG.combat.parryDashRefund);
    this.onDefendSuccess(attacker, clock, world);
    return true;
  }

  refundDash(amount) {
    this.dashCharges = Math.min(CONFIG.dash.charges, this.dashCharges + amount);
  }

  onDefendSuccess() {}

  dashedRecently(clock) {
    const elapsed = clock - this.lastDashAt;
    return elapsed >= -CONFIG.loop.timeEpsilon && elapsed <= CONFIG.feel.dodgeWindow + CONFIG.loop.timeEpsilon;
  }

  onDashAvoid(attackType, clock, world) {
    if (!this.isDashInvincible(clock) && clock < this.guardUntil - CONFIG.loop.timeEpsilon) return;
    if (attackType !== 'normal') this.showFeedback('Perfect dodge!', CONFIG.theme.telegraph[attackType], clock);
    world.playDashFeedback(this, attackType);
  }

  skillCooldownProgress(clock) {
    if (this.isSkillActive(clock)) {
      return 1 - (this.skillActiveUntil - clock) / this.skillConfig.activeDuration;
    }
    if (this.isWhiffing(clock)) {
      return 1 - (this.whiffUntil - clock) / this.skillConfig.whiffRecovery;
    }
    if (clock < this.skillReadyAt - CONFIG.loop.timeEpsilon) {
      return 1 - (this.skillReadyAt - clock) / this.skillConfig.cooldown;
    }
    return 1;
  }

  showFeedback(text, color, clock) {
    this.feedback = { text, color, until: clock + CONFIG.feedback.textDuration };
  }

  update(dt, clock, input, aimPoint, world) {
    this.refreshDash(clock);
    this.expireSkill(clock);
    this.updateStaggerEnd(clock, world);
    this.aimAngle = Math.atan2(aimPoint.y - this.y, aimPoint.x - this.x);

    this.updateForcedMove(clock, world);
    if (!this.isStaggered(clock)) this.updateActions(dt, clock, input, aimPoint, world);
    this.updateWeapon(clock, world);
    world.map.resolveCircle(this);
  }

  updateActions(dt, clock, input, aimPoint, world) {
    const skillPress = input.wasPressed('Space');
    if (skillPress && this.canUseSkill(clock)) this.useSkill(skillPress);

    const moveDirection = this.readMoveDirection(input);
    this.moveInput = moveDirection;
    const dashPress = input.wasPressed('Mouse2');
    if (dashPress && this.canDash(clock)) {
      this.startDash(dashPress.time, this.chooseDashDirection(moveDirection, aimPoint));
      world.sound('dash');
    }

    if (this.isDashing(clock)) {
      this.recordDashTrail();
      this.move(this.dashDirection, CONFIG.dash.speed * dt);
    } else if (!this.forcedMove) {
      this.move(moveDirection, this.stat('moveSpeed') * dt);
    }

    if (input.isDown('Mouse0') && !world.pointerOverUi && this.canAttack(clock)) {
      this.nextAttackAt = clock + this.stat('attackSpeed');
      this.attack(clock, world);
    }
  }

  canAttack(clock) {
    return !this.isDashing(clock) && !this.isWhiffing(clock) && clock >= this.nextAttackAt - CONFIG.loop.timeEpsilon;
  }

  attack() {}

  updateWeapon() {}

  readMoveDirection(input) {
    const x = (input.isDown('KeyD') ? 1 : 0) - (input.isDown('KeyA') ? 1 : 0);
    const y = (input.isDown('KeyS') ? 1 : 0) - (input.isDown('KeyW') ? 1 : 0);
    return this.normalize(x, y);
  }

  chooseDashDirection(moveDirection, aimPoint) {
    if (moveDirection.x !== 0 || moveDirection.y !== 0) return moveDirection;
    return this.normalize(aimPoint.x - this.x, aimPoint.y - this.y);
  }

  canDash(clock) {
    return this.dashCharges > 0 && !this.isDashing(clock) && !this.isWhiffing(clock);
  }

  recordDashTrail() {
    this.dashTrail.push({ x: this.x, y: this.y });
    if (this.dashTrail.length > CONFIG.feel.afterimage.trailLength) this.dashTrail.shift();
  }

  startDash(time, direction) {
    this.forcedMove = null;
    this.dashTrail = [];
    this.dashOrigin = { x: this.x, y: this.y };
    this.lastDashAt = time;
    if (this.dashCooldownEndsAt === null) {
      this.dashCooldownEndsAt = time + CONFIG.dash.cooldown;
    }
    this.dashCharges--;
    this.dashDirection = direction;
    this.dashEndsAt = time + CONFIG.dash.duration;
    this.invincibleUntil = time + CONFIG.dash.invincibility;
  }

  refreshDash(clock) {
    if (this.dashCooldownEndsAt === null || clock < this.dashCooldownEndsAt - CONFIG.loop.timeEpsilon) return;
    this.dashCharges = CONFIG.dash.charges;
    this.dashCooldownEndsAt = null;
  }

  dashCooldownProgress(clock) {
    if (this.dashCooldownEndsAt === null) return 1;
    return 1 - (this.dashCooldownEndsAt - clock) / CONFIG.dash.cooldown;
  }

  startForcedMove(clock, direction, settings, extras = {}) {
    this.forcedMove = {
      from: { x: this.x, y: this.y },
      direction,
      distance: settings.distance,
      duration: settings.duration,
      easePower: settings.easePower,
      startedAt: clock,
      traveled: 0,
      ...extras,
    };
  }

  updateForcedMove(clock, world) {
    const move = this.forcedMove;
    if (!move) return;
    const progress = Math.min(1, Math.max(0, (clock - move.startedAt) / move.duration));
    const target = move.distance * (1 - (1 - progress) ** move.easePower);
    const blocked = this.advanceForcedMove(move, target, world);
    if (move.traveled > 0) {
      if (move.knockback) this.updateKnockback(move, world);
      this.onForcedMoveProgress(move, world);
    }
    if (!blocked && progress < 1) return;
    this.forcedMove = null;
    if (move.knockback) this.landKnockback(move, blocked, clock, world);
  }

  advanceForcedMove(move, target, world) {
    const step = CONFIG.feel.forcedMoveProbeStep;
    let reached = move.traveled;
    let blocked = false;
    while (reached < target) {
      const next = Math.min(target, reached + step);
      const point = this.pointAlong(move, next);
      if (world.map.blocksEntity({ ...point, radius: this.radius })) {
        blocked = true;
        break;
      }
      reached = next;
    }
    move.traveled = reached;
    const position = this.pointAlong(move, reached);
    this.x = position.x;
    this.y = position.y;
    return blocked;
  }

  pointAlong(move, distance) {
    return { x: move.from.x + move.direction.x * distance, y: move.from.y + move.direction.y * distance };
  }

  freeDistance(direction, maxDistance, world) {
    const step = CONFIG.feel.forcedMoveProbeStep;
    let free = 0;
    while (free < maxDistance) {
      const next = Math.min(maxDistance, free + step);
      const point = { x: this.x + direction.x * next, y: this.y + direction.y * next, radius: this.radius };
      if (world.map.blocksEntity(point)) break;
      free = next;
    }
    return free;
  }

  onForcedMoveProgress() {}

  startSquash(clock, angle, settings) {
    this.squash = { startedAt: clock, angle, settings };
  }

  squashAmount(clock) {
    if (!this.squash) return 0;
    const { hold, release } = this.squash.settings;
    const elapsed = clock - this.squash.startedAt;
    if (elapsed < hold) return 1;
    if (elapsed < hold + release) return 1 - (elapsed - hold) / release;
    return 0;
  }

  traceBody(ctx, clock) {
    ctx.beginPath();
    const amount = this.squashAmount(clock);
    if (amount <= 0) {
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      return;
    }
    const { along, across } = this.squash.settings;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.squash.angle);
    ctx.scale(1 + (along - 1) * amount, 1 + (across - 1) * amount);
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.restore();
  }

  move(direction, distance) {
    this.x += direction.x * distance;
    this.y += direction.y * distance;
  }

  normalize(x, y) {
    const length = Math.hypot(x, y);
    return length === 0 ? { x: 0, y: 0 } : { x: x / length, y: y / length };
  }

  render(ctx, clock) {
    ctx.save();
    ctx.globalAlpha = this.isDashInvincible(clock) ? 0.45 : 1;
    this.renderWeapon(ctx, clock);
    ctx.fillStyle = clock < this.hitFlashUntil ? CONFIG.theme.hitFlash : this.classDef.color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 4;
    this.traceBody(ctx, clock);
    ctx.fill();
    ctx.stroke();
    if (this.isStaggered(clock)) this.shadeBody(ctx);
    this.renderWeaponFront(ctx, clock);
    ctx.restore();
    if (this.isStaggered(clock)) this.renderStagger(ctx, clock);
    this.renderEffects(ctx, clock);
    this.renderFeedback(ctx, clock);
  }

  renderFeedback(ctx, clock) {
    if (!this.feedback || clock >= this.feedback.until) return;
    const remaining = (this.feedback.until - clock) / CONFIG.feedback.textDuration;
    ctx.save();
    ctx.globalAlpha = remaining;
    ctx.fillStyle = this.feedback.color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 3;
    ctx.font = `bold 20px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y = this.y - this.radius - 22 - (1 - remaining) * 16;
    ctx.strokeText(this.feedback.text, this.x, y);
    ctx.fillText(this.feedback.text, this.x, y);
    ctx.restore();
  }

  shadeBody(ctx) {
    const { brightness, shadeColor } = CONFIG.combat.staggerIndicator;
    ctx.save();
    ctx.globalAlpha *= 1 - brightness;
    ctx.fillStyle = shadeColor;
    ctx.fill();
    ctx.restore();
  }

  renderStagger(ctx, clock) {
    const { arcOffset, arcWidth } = CONFIG.combat.staggerIndicator;
    const remaining = Math.max(0, Math.min(1, (this.staggeredUntil - clock) / this.staggerDuration));
    const top = -Math.PI / 2;
    ctx.save();
    ctx.strokeStyle = CONFIG.theme.telegraph.gold;
    ctx.lineWidth = arcWidth;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + arcOffset, top + Math.PI * 2 * (1 - remaining), top + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderWeapon() {}

  renderWeaponFront() {}

  renderEffects() {}
}
