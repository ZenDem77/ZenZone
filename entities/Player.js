import { CONFIG } from '../data/config.js';
import { HeavyCharge } from './HeavyCharge.js';
import { HealSkill } from './HealSkill.js';
import { StatSystem } from '../systems/StatSystem.js';
import { Inventory } from '../systems/Inventory.js';

export class Player {
  constructor(classDef, x, y) {
    this.classDef = classDef;
    this.x = x;
    this.y = y;
    this.radius = CONFIG.player.radius;
    this.level = 1;
    this.levelCap = CONFIG.difficulty.levels[0].levelCap;
    this.difficulty = 1;
    this.modifiers = [];
    this.inventory = new Inventory();
    this.checkpoint = { level: 1 };
    this.aimAngle = 0;
    this.aimPoint = { x, y };
    this.heavy = new HeavyCharge(classDef.heavy);
    this.heavyRelease = null;
    this.commit = null;
    this.slowUntil = -Infinity;
    this.slowFactor = 1;
    this.nextAttackAt = -Infinity;

    this.dashCharges = CONFIG.dash.charges;
    this.dashCooldownEndsAt = null;
    this.dashEndsAt = -Infinity;
    this.dashDirection = { x: 0, y: 0 };
    this.dashSpeedScale = 1;
    this.dashTrail = [];
    this.dashOrigin = { x, y };
    this.lastDashAt = -Infinity;
    this.lastDashScale = 1;
    this.invincibleUntil = -Infinity;
    this.guardUntil = -Infinity;
    this.forcedMove = null;
    this.squash = null;
    this.moveInput = { x: 0, y: 0 };

    this.levelProgress = 0;
    this.lastCombatAt = -Infinity;
    this.hp = this.maxHp;
    this.hitFlashUntil = -Infinity;
    this.healSkill = new HealSkill();
    this.staggeredUntil = -Infinity;
    this.staggerDuration = 0;
    this.staggerEndPending = false;
    this.staggerType = 'red';
    this.staggerStartedAt = -Infinity;
    this.counters = { defends: 0, dodges: { normal: 0, red: 0, gold: 0 }, pickups: 0 };
    this.recoverPopAt = -Infinity;
    this.motionResets = 0;

    this.defend = null;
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
    if (amount > 0) this.healSkill.cancel(clock);
  }

  applyStagger(clock, duration, { type = 'red', direction = null, world = null } = {}) {
    this.staggeredUntil = clock + duration;
    this.staggerDuration = duration;
    this.staggerEndPending = true;
    this.staggerType = type === 'gold' ? 'gold' : 'red';
    this.staggerStartedAt = clock;
    this.defend = null;
    const { onset } = CONFIG.combat.stun;
    const angle = direction ? Math.atan2(direction.y, direction.x) : 0;
    if (!this.forcedMove) this.startSquash(clock, angle, onset.squash);
    world?.events.emit('playerStaggered', { player: this, duration });
  }

  applyParryStagger(clock, world) {
    this.commit = null;
    this.applyStagger(clock, CONFIG.pvp.parryStagger, { type: 'red', world });
  }

  slowFor(clock, duration, factor) {
    this.slowUntil = clock + duration;
    this.slowFactor = factor;
  }

  slowScale(clock) {
    return clock < this.slowUntil - CONFIG.loop.timeEpsilon ? this.slowFactor : 1;
  }

  get stunColor() {
    return CONFIG.combat.stun.colors[this.staggerType];
  }

  stunElapsed(clock) {
    return Math.max(0, Math.min(this.staggerDuration, clock - this.staggerStartedAt));
  }

  applyKnockback(direction, clock) {
    this.startForcedMove(clock, direction, CONFIG.combat.knockback, { knockback: true, launched: false, nextDustAt: CONFIG.combat.knockback.dust.spacing });
  }

  updateKnockback(move, world) {
    const { knockback } = CONFIG.combat;
    const angle = Math.atan2(move.direction.y, move.direction.x);
    if (!move.launched) {
      move.launched = true;
      this.startSquash(move.startedAt, angle, { ...knockback.stretch, hold: Infinity }, move);
      world.events.emit('knockbackLaunch', { x: this.x, y: this.y, angle });
    }
    world.events.emit('knockbackScrape', { player: this, x: this.x, y: this.y });
    while (move.traveled >= move.nextDustAt - CONFIG.loop.timeEpsilon) {
      const point = this.pointAlong(move, move.nextDustAt);
      world.events.emit('knockbackDust', { x: point.x, y: point.y, angle });
      move.nextDustAt += knockback.dust.spacing;
    }
  }

  landKnockback(move, blocked, clock, world) {
    const { stretch } = CONFIG.combat.knockback;
    if (this.squash) this.startSquash(clock, this.squash.angle, { ...stretch, hold: 0 });
    if (blocked) world.applyWallSlam(this, move.direction, clock);
  }

  updateStaggerEnd(clock, world) {
    if (!this.staggerEndPending || this.isStaggered(clock)) return;
    this.staggerEndPending = false;
    const invincibility = CONFIG.combat.postStaggerInvincibility;
    if (invincibility > 0) this.guard(clock, invincibility);
    this.recoverPopAt = clock;
    world.events.emit('playerRecovered', { player: this });
  }

  noteCombat(clock) {
    this.lastCombatAt = clock;
  }

  isStaggered(clock) {
    return clock < this.staggeredUntil - CONFIG.loop.timeEpsilon;
  }

  stat(key) {
    return StatSystem.value(this, key);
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

  isDefending() {
    if (!this.defend) return false;
    return !this.defend.stance || this.defend.elapsed <= CONFIG.defend.stanceDuration + CONFIG.loop.timeEpsilon;
  }

  inStance(clock) {
    return this.defend?.stance === true && this.isDefending();
  }

  pressDefend(world) {
    const { defend } = CONFIG;
    if (this.defend) return;
    if (defend.stanceLockEnabled) {
      this.defend = { stance: true, elapsed: world.defendRewindOf(this) };
      return;
    }
    const perceived = world.perceivedGoldHit(this);
    if (perceived > defend.window * world.focusScale() + CONFIG.loop.timeEpsilon || perceived < -CONFIG.loop.timeEpsilon) return;
    this.defend = { stance: false };
  }

  expireDefend(dt, clock, world) {
    if (!this.defend) return;
    if (this.defend.stance) {
      this.defend.elapsed += (dt * world.timeScale(clock)) / world.focusScale();
      if (this.isDefending()) return;
      this.showFeedback('Whiff', CONFIG.theme.whiff, clock);
      this.defend = null;
      return;
    }
    if (world.perceivedGoldHit(this) > CONFIG.defend.window * world.focusScale() + CONFIG.loop.timeEpsilon) this.defend = null;
  }

  tryDefend(attacker, clock, world) {
    if (!this.isDefending() || this.isStaggered(clock)) return false;
    this.defend = null;
    this.refundDash(CONFIG.combat.parryDashRefund);
    this.counters.defends++;
    this.onDefendSuccess(attacker, clock, world);
    return true;
  }

  refundDash(amount) {
    this.dashCharges = Math.min(CONFIG.dash.charges, this.dashCharges + amount);
  }

  onDefendSuccess() {}

  dashedRecently(clock) {
    const elapsed = clock - this.lastDashAt;
    return elapsed >= -CONFIG.loop.timeEpsilon && elapsed <= CONFIG.feel.dodgeWindow * this.lastDashScale + CONFIG.loop.timeEpsilon;
  }

  onDashAvoid(attackType, clock, world) {
    if (!this.isDashInvincible(clock) && clock < this.guardUntil - CONFIG.loop.timeEpsilon) return;
    this.counters.dodges[attackType]++;
    if (attackType !== 'normal') this.showFeedback('Perfect dodge!', CONFIG.theme.telegraph[attackType], clock);
    world.events.emit('dashAvoid', { player: this, attackType });
  }

  showFeedback(text, color, clock, delay = 0) {
    const startsAt = clock + delay;
    this.feedback = { text, color, startsAt, until: startsAt + CONFIG.feedback.textDuration };
  }

  update(dt, clock, frame, world) {
    const aimPoint = frame.aim;
    this.refreshDash(clock);
    this.expireDefend(dt, clock, world);
    this.updateStaggerEnd(clock, world);
    this.aimAngle = Math.atan2(aimPoint.y - this.y, aimPoint.x - this.x);
    this.aimPoint = { x: aimPoint.x, y: aimPoint.y };
    if (this.isStaggered(clock)) {
      this.heavy.cancel();
      this.commit = null;
    }

    this.updateForcedMove(clock, world);
    this.releaseDetachedSquash(clock);
    if (!this.isStaggered(clock)) this.updateActions(dt, clock, frame, world);
    this.updateWeapon(clock, world);
    world.map.resolveCircle(this);
    this.healSkill.update(this, dt, clock);
  }

  updateActions(dt, clock, frame, world) {
    if (this.commit) {
      this.updateCommit(clock, world);
      return;
    }
    if (frame.pressed('defend') !== null) this.pressDefend(world);

    if (frame.pressed('heal') !== null && this.healSkill.isReady(clock)) {
      this.healSkill.start(clock);
      world.events.sound('heal');
    }

    const moveDirection = { ...frame.move };
    this.moveInput = moveDirection;
    const dashTime = frame.pressed('dash');
    if (dashTime !== null && this.canDash(clock)) {
      this.startDash(dashTime, this.chooseDashDirection(moveDirection, frame.aim), world.focusScale());
      this.dashSpeedScale = world.water.dashMultiplier(this);
      if (CONFIG.heavyAttack.heavyChargeCancelOnDash) this.heavy.cancel();
      world.events.sound('dash');
    }

    if (this.isDashing(clock)) {
      this.recordDashTrail();
      this.move(this.dashDirection, CONFIG.dash.speed * this.dashSpeedScale * this.slowScale(clock) * dt);
    } else if (!this.forcedMove) {
      this.move(moveDirection, this.moveSpeed(clock) * world.water.speedMultiplier(this) * this.slowScale(clock) * dt);
    }

    this.updateAttackInput(clock, frame, world);
  }

  updateAttackInput(clock, frame, world) {
    const pressTime = frame.pressed('attack');
    if (pressTime !== null && !frame.uiBlocked && !this.heavy.holding && this.heavy.isReady(clock)) this.heavy.press(pressTime);
    else if (this.canChargeFromHold(clock, frame)) this.heavy.beginCharge(clock);
    if (this.heavy.holding) {
      const result = this.heavy.update(clock, frame.attackDown, !this.inStance(clock));
      if (result?.tap && this.canAttack(clock)) this.fireAttack(clock, world);
      if (result?.released) this.releaseHeavy(clock, world, result);
      return;
    }
    if (frame.attackDown && !frame.uiBlocked && this.canAttack(clock)) this.fireAttack(clock, world);
  }

  canChargeFromHold(clock, frame) {
    if (this.heavy.holding || !this.heavy.isReady(clock) || frame.uiBlocked) return false;
    return frame.attackDown && this.canAttack(clock);
  }

  fireAttack(clock, world) {
    this.nextAttackAt = clock + this.stat('attackSpeed');
    this.attack(clock, world);
  }

  onHeavyRelease() {}

  releaseHeavy(clock, world, result) {
    const commit = world.heavyCommit();
    if (commit <= 0) {
      this.recordHeavyRelease(clock, world);
      this.onHeavyRelease(clock, world, result);
      return;
    }
    this.commit = { releasedAt: clock, strikeAt: clock + commit, lockAt: clock + commit - CONFIG.pvp.aimLock, result, aimAngle: null, aimPoint: null };
    this.moveInput = { x: 0, y: 0 };
    world.events.emit('heavyCommit', { player: this, strikeAt: this.commit.strikeAt });
    world.events.sound('goldCue');
  }

  updateCommit(clock, world) {
    const { commit } = this;
    const epsilon = CONFIG.loop.timeEpsilon;
    this.moveInput = { x: 0, y: 0 };
    if (commit.aimAngle === null && clock >= commit.lockAt - epsilon) {
      commit.aimAngle = this.aimAngle;
      commit.aimPoint = { ...this.aimPoint };
    }
    if (commit.aimAngle !== null) {
      this.aimAngle = commit.aimAngle;
      this.aimPoint = { ...commit.aimPoint };
    }
    if (clock < commit.strikeAt - epsilon) return;
    this.commit = null;
    this.recordHeavyRelease(clock, world);
    this.onHeavyRelease(clock, world, commit.result);
  }

  commitThreatIn(target, clock) {
    if (!this.commit) return Infinity;
    const untilStrike = Math.max(0, this.commit.strikeAt - clock);
    const heavy = this.classDef.heavy;
    if (heavy.dash) return untilStrike + heavy.dash.duration;
    const gap = Math.max(0, Math.hypot(target.x - this.x, target.y - this.y) - this.radius - target.radius);
    return untilStrike + gap / heavy.launchSpeed;
  }

  recordHeavyRelease(clock, world) {
    const melee = this.classDef.id === 'melee';
    this.heavyRelease = {
      time: clock,
      x: this.x,
      y: this.y,
      angle: this.aimAngle,
      melee,
      length: melee ? this.heavyTargetDistance(world) : this.classDef.heavy.range,
      reach: melee ? this.reach : 0,
      radius: this.radius,
    };
  }

  heavyTargetDistance(world = null) {
    const { range, minRange } = this.classDef.heavy;
    const distance = Math.hypot(this.aimPoint.x - this.x, this.aimPoint.y - this.y);
    const wanted = Math.min(range, Math.max(minRange ?? 0, distance));
    if (!world) return wanted;
    return this.freeDistance({ x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) }, wanted, world);
  }

  moveSpeed(clock) {
    const stance = this.inStance(clock) ? CONFIG.defend.stanceMoveSpeedMultiplier : 1;
    const charge = this.heavy.charging ? CONFIG.heavyAttack.heavyChargeMoveMultiplier : 1;
    return this.stat('moveSpeed') * stance * charge;
  }

  canAttack(clock) {
    return !this.isDashing(clock) && !this.inStance(clock) && clock >= this.nextAttackAt - CONFIG.loop.timeEpsilon;
  }

  attack() {}

  updateWeapon() {}

  chooseDashDirection(moveDirection, aimPoint) {
    if (moveDirection.x !== 0 || moveDirection.y !== 0) return moveDirection;
    return this.normalize(aimPoint.x - this.x, aimPoint.y - this.y);
  }

  canDash(clock) {
    return this.dashCharges > 0 && !this.isDashing(clock) && !this.inStance(clock);
  }

  recordDashTrail() {
    this.dashTrail.push({ x: this.x, y: this.y });
    if (this.dashTrail.length > CONFIG.feel.afterimage.trailLength) this.dashTrail.shift();
  }

  startDash(time, direction, timeScale = 1) {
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
    this.lastDashScale = timeScale;
    this.invincibleUntil = time + CONFIG.dash.invincibility * timeScale;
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
      this.onForcedMoveProgress(move, world, clock);
    }
    if (!blocked && progress < 1) return;
    this.forcedMove = null;
    if (move.knockback) this.landKnockback(move, blocked, clock, world);
    this.onForcedMoveEnd(move, clock, world);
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

  onForcedMoveEnd() {}

  isHeavyDashing() {
    return Boolean(this.forcedMove?.heavyDash);
  }

  startSquash(clock, angle, settings, move = null) {
    this.squash = { startedAt: clock, angle, settings, move };
  }

  releaseDetachedSquash(clock) {
    const squash = this.squash;
    if (!squash?.move || squash.move === this.forcedMove) return;
    const release = squash.settings.release > 0 ? squash.settings.release : CONFIG.feel.squashFallbackRelease;
    this.startSquash(clock, squash.angle, { ...squash.settings, hold: 0, release });
  }

  resetMotion() {
    this.forcedMove = null;
    this.squash = null;
    this.dashEndsAt = -Infinity;
    this.dashTrail = [];
    this.heavy.cancel();
    this.commit = null;
    this.motionResets++;
  }

  move(direction, distance) {
    this.x += direction.x * distance;
    this.y += direction.y * distance;
  }

  normalize(x, y) {
    const length = Math.hypot(x, y);
    return length === 0 ? { x: 0, y: 0 } : { x: x / length, y: y / length };
  }

  previewAttack() {}

  updatePreview() {}
}
