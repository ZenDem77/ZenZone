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

    this.exp = 0;
    this.unspentPoints = 0;
    this.hp = this.maxHp;
    this.hitFlashUntil = -Infinity;
    this.staggeredUntil = -Infinity;
    this.knockbackUntil = -Infinity;
    this.knockbackDirection = { x: 0, y: 0 };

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
  }

  applyKnockback(direction, clock) {
    this.knockbackDirection = direction;
    this.knockbackUntil = clock + CONFIG.combat.knockback.duration;
  }

  isStaggered(clock) {
    return clock < this.staggeredUntil - CONFIG.loop.timeEpsilon;
  }

  isKnockedBack(clock) {
    return clock < this.knockbackUntil - CONFIG.loop.timeEpsilon;
  }

  stat(key) {
    const { base, perPoint } = this.classDef.stats[key];
    return base + perPoint * (this.statPoints[key] ?? 0);
  }

  isDashing(clock) {
    return clock < this.dashEndsAt - CONFIG.loop.timeEpsilon;
  }

  isInvincible(clock) {
    return clock < this.invincibleUntil - CONFIG.loop.timeEpsilon;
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
    this.aimAngle = Math.atan2(aimPoint.y - this.y, aimPoint.x - this.x);

    if (this.isKnockedBack(clock)) {
      this.move(this.knockbackDirection, CONFIG.combat.knockback.speed * dt);
    }
    if (!this.isStaggered(clock)) this.updateActions(dt, clock, input, aimPoint, world);
    this.updateWeapon(clock, world);
    world.map.resolveCircle(this);
  }

  updateActions(dt, clock, input, aimPoint, world) {
    const skillPress = input.wasPressed('Space');
    if (skillPress && this.canUseSkill(clock)) this.useSkill(skillPress);

    const moveDirection = this.readMoveDirection(input);
    const dashPress = input.wasPressed('Mouse2');
    if (dashPress && this.canDash(clock)) {
      this.startDash(dashPress.time, this.chooseDashDirection(moveDirection, aimPoint));
      world.sound('dash');
    }

    if (this.isDashing(clock)) {
      this.recordDashTrail();
      this.move(this.dashDirection, CONFIG.dash.speed * dt);
    } else {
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
    ctx.globalAlpha = this.isInvincible(clock) ? 0.45 : 1;
    this.renderWeapon(ctx, clock);
    ctx.fillStyle = clock < this.hitFlashUntil ? CONFIG.theme.hitFlash : this.classDef.color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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

  renderStagger(ctx, clock) {
    ctx.save();
    ctx.strokeStyle = CONFIG.theme.stagger;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -clock * 60;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderWeapon() {}

  renderEffects() {}
}
