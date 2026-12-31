import { CONFIG } from '../data/config.js';
import { SETTLEMENT_TEXT } from '../data/settlements.js';
import { HeavyCharge } from './HeavyCharge.js';
import { HeavyChargeVisual } from '../effects/HeavyChargeVisual.js';
import { StunIndicator } from '../effects/StunIndicator.js';
import { StunStarBurst } from '../effects/StunStarBurst.js';
import { VignetteEffect } from '../effects/VignetteEffect.js';
import { HealAura } from '../effects/HealAura.js';
import { HealSkill } from './HealSkill.js';
import { ClassLook } from '../render/ClassLook.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { TargetLock } from '../systems/TargetLock.js';
import { Poison } from './Poison.js';
import { TouchAim } from './TouchAim.js';
import { SkillAim } from './SkillAim.js';
import { Inventory } from '../systems/Inventory.js';
import { DustPuff } from '../effects/DustPuff.js';

export class Player {
  constructor(classDef, x, y) {
    this.classDef = classDef;
    this.x = x;
    this.y = y;
    this.radius = CONFIG.player.radius;
    this.unarmed = false;
    this.level = 1;
    this.levelCap = CONFIG.difficulty.levels[0].levelCap;
    this.difficulty = 1;
    this.modifiers = [];
    this.path = [];
    this.minorRank = 0;
    this.passive = null;
    this.pathSkill = null;
    this.pathGlyph = null;
    this.ultimate = null;
    this.ultimateGlyph = null;
    this.look = null;
    this.blessings = null;
    this.totem = null;
    this.title = null;
    this.sheltered = false;
    this.beyondHarm = false;
    this.inventory = new Inventory();
    this.checkpoint = { level: 1 };
    this.aimAngle = 0;
    this.cursor = { x, y };
    this.aimPoint = { x, y };
    this.lock = classDef.targetLock ? new TargetLock(classDef.targetLock) : null;
    this.skillAim = classDef.targetLock?.aim ? new SkillAim(classDef.targetLock.aim) : null;
    this.touchAim = new TouchAim();
    this.hand = null;
    this.heavy = new HeavyCharge(classDef.heavy);
    this.heavyVisual = new HeavyChargeVisual(classDef.heavy);
    this.heavyRelease = null;
    this.chargeSounding = false;
    this.fullSounding = false;
    this.healSounding = false;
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
    this.dashStarts = [];
    this.invincibleUntil = -Infinity;
    this.guardUntil = -Infinity;
    this.immuneUntil = -Infinity;
    this.captor = null;
    this.poison = new Poison();
    this.forcedMove = null;
    this.squash = null;
    this.moveInput = { x: 0, y: 0 };

    this.levelProgress = 0;
    this.lastCombatAt = -Infinity;
    this.hp = this.maxHp;
    this.hitFlashUntil = -Infinity;
    this.healGlowAge = Infinity;
    this.healAura = new HealAura();
    this.healSkill = new HealSkill();
    this.staggeredUntil = -Infinity;
    this.staggerDuration = 0;
    this.staggerEndPending = false;
    this.staggerType = 'red';
    this.staggerStartedAt = -Infinity;
    this.counters = { defends: 0, dodges: { normal: 0, red: 0, gold: 0 }, pickups: 0, wounds: 0, skills: 0, ultimates: 0 };
    this.stunAge = 0;
    this.recoverPopAt = -Infinity;

    this.defend = null;
    this.feedback = null;
  }

  get className() {
    return ClassSystem.nameFor(this.classDef, this.path);
  }

  get color() {
    return this.look?.color ?? this.classDef.color;
  }

  get accent() {
    return this.look?.accent ?? this.classDef.color;
  }

  setLook(id) {
    this.look = ClassLook.for(id ?? this.classDef.id);
    this.wearWeapon(this.look?.weapon ?? null);
  }

  wearWeapon() {}

  setPath(path, minorRank = this.minorRank) {
    const [first, second, third] = ClassSystem.stages(this.classDef, path);
    const { pathSkill: previousSkill, ultimate: previousUltimate } = this;
    this.passive?.detach();
    this.path = [first, second, third].filter(Boolean).map((stage) => stage.id);
    this.minorRank = ClassSystem.cleanMinorRank(this.classDef, this.path, minorRank);
    const improve = (settings, target) => ClassSystem.improved(settings, first, target, this.minorRank);
    this.heavy.settings = improve({ ...this.classDef.heavy, ...first?.heavy }, 'heavy');
    this.passive = first ? new first.passive.type(improve(first.passive, 'passive'), this) : null;
    this.pathSkill = second ? new second.skill.type(improve(second.skill, 'skill'), this) : null;
    if (this.pathSkill && previousSkill?.constructor === this.pathSkill.constructor) this.pathSkill.readyAt = previousSkill.readyAt;
    this.pathGlyph = second?.glyph ?? null;
    this.ultimate = third ? new third.ultimate.type(third.ultimate, this) : null;
    if (this.ultimate && previousUltimate?.constructor === this.ultimate.constructor) this.ultimate.resume(previousUltimate);
    this.ultimateGlyph = third?.glyph ?? null;
    this.setLook(this.path.at(-1));
    this.passive?.attach();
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
    if (amount <= 0) return;
    this.counters.wounds += 1;
    this.healSkill.cancel(clock);
  }

  applyStagger(clock, duration, { type = 'red', direction = null, world = null } = {}) {
    this.staggeredUntil = clock + duration;
    this.staggerDuration = duration;
    this.staggerEndPending = true;
    this.staggerType = type === 'gold' ? 'gold' : 'red';
    this.staggerStartedAt = clock;
    this.stunAge = 0;
    this.defend = null;
    const { onset } = CONFIG.combat.stun;
    const angle = direction ? Math.atan2(direction.y, direction.x) : 0;
    if (!this.forcedMove) this.startSquash(clock, angle, onset.squash);
    if (!world) return;
    if (this.staggerType === 'red') world.effects.addScreen(new VignetteEffect(this.stunColor, onset.vignette));
    world.startStunLoop?.(duration);
  }

  get stunColor() {
    return CONFIG.combat.stun.colors[this.staggerType];
  }

  stunElapsed(clock) {
    return Math.max(0, Math.min(this.staggerDuration, clock - this.staggerStartedAt));
  }

  applyKnockback(direction, clock, impact) {
    this.startForcedMove(clock, direction, CONFIG.combat.knockback, { knockback: true, impact, launched: false, nextDustAt: CONFIG.combat.knockback.dust.spacing });
  }

  updateKnockback(move, world) {
    const { knockback } = CONFIG.combat;
    const angle = Math.atan2(move.direction.y, move.direction.x);
    if (!move.launched) {
      move.launched = true;
      this.startSquash(move.startedAt, angle, { ...knockback.stretch, hold: Infinity }, move);
      world.effects.fanSparks(this.x, this.y, angle, CONFIG.theme.telegraph.gold, knockback.sparks);
      world.effects.add(new DustPuff(this.x, this.y, angle + Math.PI, knockback.dust, knockback.dust.launchScale));
    }
    move.impact.addScrapePoint(this.x, this.y);
    while (move.traveled >= move.nextDustAt - CONFIG.loop.timeEpsilon) {
      const point = this.pointAlong(move, move.nextDustAt);
      world.effects.add(new DustPuff(point.x, point.y, angle + Math.PI, knockback.dust));
      move.nextDustAt += knockback.dust.spacing;
    }
  }

  landKnockback(move, blocked, clock, world) {
    const { stretch } = CONFIG.combat.knockback;
    if (this.squash) this.startSquash(clock, this.squash.angle, { ...stretch, hold: 0 });
    if (blocked) world.playWallSlam(this, move.direction);
  }

  updateStaggerEnd(clock, world) {
    if (!this.staggerEndPending || this.isStaggered(clock)) return;
    this.staggerEndPending = false;
    const invincibility = CONFIG.combat.postStaggerInvincibility;
    if (invincibility > 0) this.guard(clock, invincibility);
    const { pulse } = CONFIG.combat.staggerIndicator;
    world.effects.ring(this.x, this.y, pulse.color, pulse);
    const stars = StunIndicator.starPositions(this.x, this.y, this.radius, CONFIG.combat.stun.stars.count[this.staggerType], this.staggerDuration, this.staggerDuration);
    world.effects.add(new StunStarBurst(this.x, this.y, stars, this.stunColor));
    this.recoverPopAt = clock;
    world.stopStunLoop?.();
    world.sound('stunRecover');
  }

  noteCombat(clock) {
    this.title?.noteCombat(clock);
    this.lastCombatAt = clock;
  }

  isStaggered(clock) {
    return clock < this.staggeredUntil - CONFIG.loop.timeEpsilon;
  }

  shieldTotal() {
    const shields = [this.pathSkill, this.ultimate].filter((source) => source?.shield > 0);
    return { left: shields.reduce((sum, { shield }) => sum + shield, 0), max: shields.reduce((sum, { maxShield }) => sum + maxShield, 0) };
  }

  stat(key) {
    return StatSystem.value(this, key);
  }

  get viewScale() {
    return 1;
  }

  passesThrough() {
    return false;
  }

  hidesFrom(enemy) {
    return Boolean(this.unseen?.hides(enemy));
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

  makeImmune(clock, duration) {
    this.immuneUntil = Math.max(this.immuneUntil, clock + duration);
  }

  isImmune(clock) {
    return clock < this.immuneUntil - CONFIG.loop.timeEpsilon;
  }

  refuseHarm(clock, world) {
    if (!this.isImmune(clock)) return false;
    const { text, color, sound } = CONFIG.guide.immunity;
    this.showFeedback(text, color, clock);
    world?.sound(sound);
    return true;
  }

  isDefending() {
    if (!this.defend) return false;
    return !this.defend.stance || this.defend.elapsed <= CONFIG.defend.stanceDuration + CONFIG.loop.timeEpsilon;
  }

  inStance(clock) {
    return this.defend?.stance === true && this.isDefending();
  }

  pressDefend(press, world) {
    const { defend } = CONFIG;
    if (this.defend) return;
    if (defend.stanceLockEnabled) {
      this.defend = { stance: true, elapsed: 0 };
      world.sound('guardUp');
      return;
    }
    if (world.goldHitIn(this) > defend.window * world.focusScale() + CONFIG.loop.timeEpsilon) return;
    this.defend = { stance: false };
  }

  expireDefend(dt, clock, world) {
    if (!this.defend) return;
    if (this.defend.stance) {
      this.defend.elapsed += (dt * world.timeScale(clock)) / world.focusScale();
      if (this.isDefending()) return;
      this.showFeedback('Whiff', CONFIG.theme.whiff, clock);
      world.sound('guardWhiff');
      this.defend = null;
      return;
    }
    if (world.goldHitIn(this) > CONFIG.defend.window * world.focusScale() + CONFIG.loop.timeEpsilon) this.defend = null;
  }

  tryDefend(attacker, clock, world, source = attacker) {
    if (!this.isDefending() || this.isStaggered(clock)) return false;
    this.rewardDefense(clock, world);
    this.onDefendSuccess(attacker, clock, world, source);
    return true;
  }

  rewardDefense(clock, world) {
    this.defend = null;
    this.refundDash(CONFIG.combat.parryDashRefund);
    this.counters.defends++;
    this.title?.count('evades');
    this.passive?.onDefense(clock, world);
    this.ultimate?.gainDefense();
    this.blessings?.onDefense(clock, world);
  }

  refundDash(amount) {
    this.dashCharges = Math.min(CONFIG.dash.charges, this.dashCharges + amount);
  }

  get shotReach() {
    return null;
  }

  onDefendSuccess() {}

  swat() {}

  static inDodgeWindow(clock, at, scale) {
    const elapsed = clock - at;
    return elapsed >= -CONFIG.loop.timeEpsilon && elapsed <= CONFIG.feel.dodgeWindow * scale + CONFIG.loop.timeEpsilon;
  }

  dashedRecently(clock) {
    return Player.inDodgeWindow(clock, this.lastDashAt, this.lastDashScale);
  }

  noteDash(clock, { x, y }, scale = 1) {
    this.lastDashAt = clock;
    this.lastDashScale = scale;
    this.dashStarts = [...this.dashStarts.filter(({ at, scale: past }) => Player.inDodgeWindow(clock, at, past)), { at: clock, scale, x, y }];
  }

  dodgeSpots(clock) {
    return this.dashStarts
      .filter(({ at, scale }) => Player.inDodgeWindow(clock, at, scale))
      .map(({ x, y }) => ({ x, y, radius: this.radius + CONFIG.feel.dodgeSlack }));
  }

  onDashAvoid(attackType, clock, world) {
    if (!this.isDashInvincible(clock) && clock < this.guardUntil - CONFIG.loop.timeEpsilon) return;
    this.counters.dodges[attackType]++;
    this.title?.count('evades');
    if (attackType !== 'normal') {
      this.passive?.onDefense(clock, world);
      this.ultimate?.gainDefense();
      this.blessings?.onDefense(clock, world);
      this.showFeedback('Perfect dodge!', CONFIG.theme.telegraph[attackType], clock);
      world.sound('dodge');
    }
    world.playDashFeedback(this, attackType);
  }


  showFeedback(text, color, clock, delay = 0) {
    const startsAt = clock + delay;
    this.feedback = { text, color, startsAt, until: startsAt + CONFIG.feedback.textDuration };
  }

  update(dt, clock, input, pointer, world) {
    this.hand = input.hand ?? null;
    const aimPoint = this.hand ? this.touchAim.point(this, this.hand) : pointer;
    this.cursor = { x: aimPoint.x, y: aimPoint.y };
    this.updateLock(clock, aimPoint, world);
    this.refreshDash(clock);
    this.expireDefend(dt, clock, world);
    this.updateStaggerEnd(clock, world);
    this.aimAt(aimPoint);
    if (this.isStaggered(clock)) {
      this.heavy.cancel();
      this.skillAim?.reset();
    }

    this.updateForcedMove(clock, world);
    this.releaseDetachedSquash(clock);
    if (this.captor?.grips) this.struggle(clock, input, world);
    else if (!this.isStaggered(clock)) this.updateActions(dt, clock, input, aimPoint, world);
    this.updateWeapon(clock, world);
    this.updateChargeSound(clock, world);
    world.map.resolveCircle(this);
    this.healSkill.update(this, dt, clock);
    this.passive?.update(clock, world);
    this.pathSkill?.tick(dt, clock, world);
    this.ultimate?.update(dt, clock, world);
    this.updateHealSound(clock, world);
  }

  get lockFull() {
    return false;
  }

  updateLock(clock, aimPoint, world) {
    if (this.sheltered) this.lock?.reset();
    else this.lock?.update(this, this.hand || this.handAiming ? null : aimPoint, world, clock);
  }

  get handAiming() {
    if (this.hand) return (this.heavy.charging && this.hand.dragging) || Boolean(this.skillAim?.handAiming);
    return Boolean(this.skillAim) && (this.heavy.charging || this.skillAim.handAiming);
  }

  shotTime() {
    return 0;
  }

  get extraReach() {
    return 0;
  }

  canTarget() {
    return true;
  }

  aimAt(point) {
    const { x, y } = this.lock?.target?.alive && !this.handAiming ? this.lock.aimSpot(this) : point;
    this.aimAngle = Math.atan2(y - this.y, x - this.x);
    this.aimPoint = { x, y };
  }

  greetStun(clock, world) {
    this.captor = null;
    this.poison.clear();
    if (this.isStaggered(clock)) world.stopStunLoop?.();
    this.staggeredUntil = -Infinity;
    this.staggerEndPending = false;
    if (this.forcedMove?.knockback) this.forcedMove = null;
    if (this.pathSkill) this.pathSkill.readyAt = -Infinity;
  }

  midCombo(clock) {
    return Boolean(this.pathSkill?.pending) || clock < this.nextAttackAt;
  }

  seize(captor) {
    this.captor = captor;
    this.forcedMove = null;
    this.dashEndsAt = -Infinity;
    this.defend = null;
    this.moveInput = { x: 0, y: 0 };
    if (captor.grips) this.dropAttack();
  }

  letGo(captor) {
    if (this.captor === captor) this.captor = null;
  }

  settle() {}

  dropAttack() {
    this.heavy.cancel();
    this.skillAim?.reset();
  }

  struggle(clock, input, world) {
    if (input.wasPressed('Space')) this.captor.onStruggle(clock, world);
  }

  relocate({ x, y }) {
    if (this.forcedMove) this.forcedMove.from = { x: this.forcedMove.from.x + x - this.x, y: this.forcedMove.from.y + y - this.y };
    this.dashTrail = [];
    this.dashOrigin = { x, y };
    this.x = x;
    this.y = y;
  }

  updateHealSound(clock, world) {
    const active = this.healSkill.isActive(clock);
    if (this.healSounding && !active) world.sound(this.healSkill.broken ? 'healBreak' : 'healDone');
    this.healSounding = active;
  }

  heldSound(clock) {
    return this.heavy.isFull(clock) ? { name: 'heavyHold', level: 1 } : null;
  }

  hush() {
    return 0;
  }

  updateChargeSound(clock, world) {
    const full = this.heavy.isFull(clock);
    if (full && !this.fullSounding) world.sound('heavyFull');
    this.fullSounding = full;
    if (this.heavy.charging === this.chargeSounding) return;
    this.chargeSounding = this.heavy.charging;
    if (this.chargeSounding) world.startSound('charge');
    else world.stopSound('charge');
  }

  updateActions(dt, clock, input, aimPoint, world) {
    const defendPress = input.wasPressed('Space');
    if (defendPress) this.pressDefend(defendPress, world);

    this.listenHeal(clock, input, world);

    const moveDirection = this.readMoveDirection(input);
    this.moveInput = moveDirection;
    if (this.sheltered) this.keepPeace(clock, input, world);
    const skillPress = !this.sheltered && this.pathSkill && input.wasPressed(CONFIG.classUpgrades.key);
    const aimed = this.skillAim?.update(input, clock, world) ?? null;
    if ((aimed && aimed === this.pathSkill) || (skillPress && !this.holdToAim(this.pathSkill, CONFIG.classUpgrades.key, clock, input))) {
      if (!this.pathSkill.use(clock, world, moveDirection)) world.sound('skillDenied');
    }
    const ultimatePress = !this.sheltered && this.ultimate && input.wasPressed(CONFIG.ultimate.key);
    if ((aimed && aimed === this.ultimate) || (ultimatePress && !this.holdToAim(this.ultimate, CONFIG.ultimate.key, clock, input))) {
      if (this.ultimate.use(clock, world)) return;
      world.sound('skillDenied');
    }
    const dashPress = input.wasPressed('Mouse2');
    if (dashPress) this.pressDash(dashPress, moveDirection, clock, aimPoint, world);

    if (this.isDashing(clock)) {
      this.dropDashGhost(world);
      this.recordDashTrail();
      this.move(this.dashDirection, CONFIG.dash.speed * this.dashSpeedScale * dt);
    } else if (!this.forcedMove && !this.captor) {
      this.move(moveDirection, this.moveSpeed(clock) * world.water.speedMultiplier(this) * world.groundSpeed(this) * dt);
    }

    this.updateAttackInput(clock, input, world);
  }

  listenHeal(clock, input, world) {
    if (!input.wasPressed(CONFIG.heal.key)) return;
    const ready = this.healSkill.isReady(clock);
    if (ready) this.healSkill.start(clock);
    world.sound(ready ? 'heal' : 'skillDenied');
  }

  pressDash({ time }, moveDirection, clock, aimPoint, world) {
    if (this.canDash(clock)) {
      this.startDash(time, this.chooseDashDirection(moveDirection, aimPoint), world.focusScale());
      this.dashSpeedScale = world.water.dashMultiplier(this);
      if (CONFIG.heavyAttack.heavyChargeCancelOnDash) this.heavy.cancel();
      this.skillAim?.reset();
      world.sound('dash');
    } else if (this.dashCharges <= 0 || this.captor) world.sound('skillDenied');
  }

  holdToAim(skill, key, clock, input) {
    if (!this.skillAim || !skill.settings.aimed || !skill.isReady(clock) || !input.isDown(key)) return false;
    this.skillAim.begin(skill, key, clock, input);
    return true;
  }

  keepPeace(clock, input, world) {
    this.heavy.cancel();
    this.skillAim?.reset();
    const keys = [this.pathSkill && CONFIG.classUpgrades.key, this.ultimate && CONFIG.ultimate.key, !world.pointerOverUi && 'Mouse0'];
    if (!keys.some((key) => key && input.wasPressed(key))) return;
    this.showFeedback(SETTLEMENT_TEXT.peace.standard, CONFIG.theme.whiff, clock);
    world.sound('skillDenied');
  }

  updateAttackInput(clock, input, world) {
    if (this.sheltered) return;
    const press = input.wasPressed('Mouse0');
    if (press && !world.pointerOverUi && !this.heavy.holding && this.heavy.isReady(clock)) this.heavy.press(press.time);
    else if (this.canChargeFromHold(clock, input, world)) this.heavy.beginCharge(clock);
    if (this.heavy.holding) {
      const result = this.heavy.update(clock, input.isDown('Mouse0'), !this.inStance(clock));
      if (result?.tap && this.canAttack(clock)) this.fireAttack(clock, world);
      if (result?.released) {
        this.recordHeavyRelease(clock, world);
        this.onHeavyRelease(clock, world, result);
      }
      return;
    }
    if (input.isDown('Mouse0') && !world.pointerOverUi && this.canAttack(clock)) this.fireAttack(clock, world);
  }

  canChargeFromHold(clock, input, world) {
    if (this.heavy.holding || !this.heavy.isReady(clock) || world.pointerOverUi) return false;
    return input.isDown('Mouse0') && this.canAttack(clock);
  }

  fireAttack(clock, world) {
    this.nextAttackAt = clock + this.stat('attackSpeed');
    this.attack(clock, world);
  }

  onHeavyRelease() {}

  recordHeavyRelease(clock, world) {
    this.heavyRelease = { time: clock, x: this.x, y: this.y, angle: this.aimAngle, ...this.heavyShape(world) };
  }

  heavyShape() {
    return { length: this.heavy.settings.range, halfWidth: this.radius };
  }

  heavyTargetDistance(world = null) {
    const { range, minRange } = this.heavy.settings;
    const distance = Math.hypot(this.aimPoint.x - this.x, this.aimPoint.y - this.y);
    const wanted = Math.min(range, Math.max(minRange ?? 0, distance));
    if (!world) return wanted;
    return this.freeDistance({ x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) }, wanted, world);
  }

  startHealGlow() {
    this.healGlowAge = 0;
  }

  healGlowStrength() {
    const { levelUpDuration, fadeTime } = CONFIG.regenGlow;
    const healing = this.healSkill.glow;
    if (this.healGlowAge >= levelUpDuration) return healing;
    return Math.max(healing, Math.min(1, this.healGlowAge / fadeTime, (levelUpDuration - this.healGlowAge) / fadeTime));
  }

  updateRealtime(realDt, clock, world) {
    this.look?.update(realDt, this, clock);
    this.lock?.updateRealtime(realDt, this.lockFull);
    this.healGlowAge += realDt;
    if (this.healAura.update(realDt, this.healGlowStrength())) world.sound('healSparkle');
    this.healSkill.updateGlow(realDt, clock);
    if (this.isStaggered(clock)) this.stunAge += realDt;
    this.heavyVisual.update(realDt, this, clock, world);
  }

  moveSpeed(clock) {
    const stance = this.inStance(clock) ? CONFIG.defend.stanceMoveSpeedMultiplier : 1;
    const charge = this.heavy.charging && !this.pathSkill?.freesCharge(clock) ? CONFIG.heavyAttack.heavyChargeMoveMultiplier : 1;
    return this.stat('moveSpeed') * stance * charge * (this.pathSkill?.moveMultiplier(clock) ?? 1) * (this.ultimate?.moveMultiplier(clock) ?? 1);
  }

  canAttack(clock) {
    return !this.isDashing(clock) && !this.inStance(clock) && clock >= this.nextAttackAt - CONFIG.loop.timeEpsilon;
  }

  attack() {}

  updateWeapon() {}

  readMoveDirection(input) {
    if (input.stick) return input.stick;
    const x = (input.isDown('KeyD') ? 1 : 0) - (input.isDown('KeyA') ? 1 : 0);
    const y = (input.isDown('KeyS') ? 1 : 0) - (input.isDown('KeyW') ? 1 : 0);
    return this.normalize(x, y);
  }

  chooseDashDirection(moveDirection, aimPoint) {
    if (moveDirection.x !== 0 || moveDirection.y !== 0) return moveDirection;
    return this.normalize(aimPoint.x - this.x, aimPoint.y - this.y);
  }

  canDash(clock) {
    return this.dashCharges > 0 && !this.captor && !this.isDashing(clock) && !this.inStance(clock);
  }

  recordDashTrail() {
    this.dashTrail.push({ x: this.x, y: this.y });
    if (this.dashTrail.length > CONFIG.feel.afterimage.trailLength) this.dashTrail.shift();
  }

  dropDashGhost(world) {
    if (!this.look) return;
    const { dashGhosts } = CONFIG.classLook;
    const last = this.dashGhostAt ?? this.dashOrigin;
    if (Math.hypot(this.x - last.x, this.y - last.y) < dashGhosts.spacing) return;
    this.dashGhostAt = { x: this.x, y: this.y };
    world.effects.ghost(this.x, this.y, this.radius, this.accent, dashGhosts);
  }

  startDash(time, direction, timeScale = 1) {
    this.forcedMove = null;
    this.dashTrail = [];
    this.dashOrigin = { x: this.x, y: this.y };
    this.dashGhostAt = null;
    this.noteDash(time, this, timeScale);
    if (this.dashCooldownEndsAt === null) {
      this.dashCooldownEndsAt = time + CONFIG.dash.cooldown;
    }
    this.dashCharges--;
    this.dashDirection = direction;
    this.dashEndsAt = time + CONFIG.dash.duration;
    this.invincibleUntil = time + CONFIG.dash.invincibility * timeScale;
  }

  drainDashes(clock) {
    this.dashCharges = 0;
    this.dashCooldownEndsAt = clock + CONFIG.dash.cooldown;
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
      move.thrown?.travel(move, world);
      this.onForcedMoveProgress(move, world, clock);
    }
    if (!blocked && progress < 1) return;
    this.forcedMove = null;
    if (move.knockback) this.landKnockback(move, blocked, clock, world);
    move.thrown?.land(move, clock, world);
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

  landingBehind(attacker, world, { most, behind, turns }) {
    const { x: dx, y: dy } = CombatSystem.directionBetween(this, attacker);
    const reach = (attacker.radius ?? 0) + this.radius + behind;
    if (!attacker.radius || Math.hypot(attacker.x - this.x, attacker.y - this.y) - attacker.radius - this.radius > most) return null;
    const base = Math.atan2(dy, dx);
    for (const turn of turns) {
      const angle = base + (turn * Math.PI) / 180;
      const spot = { x: attacker.x + Math.cos(angle) * reach, y: attacker.y + Math.sin(angle) * reach };
      const distance = Math.hypot(spot.x - this.x, spot.y - this.y);
      const direction = CombatSystem.directionBetween(this, spot);
      if (this.freeDistance(direction, distance, world) >= distance - CONFIG.loop.timeEpsilon) return spot;
    }
    return null;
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
    this.captor = null;
    this.forcedMove = null;
    this.squash = null;
    this.dashEndsAt = -Infinity;
    this.dashTrail = [];
    this.heavy.cancel();
    this.heavyVisual.reset();
    this.lock?.reset();
    this.skillAim?.reset();
    this.passive?.reset();
    this.pathSkill?.cancelCast();
    this.pathSkill?.reset();
    this.ultimate?.reset();
  }

  meetBoss() {}

  get stacks() {
    return null;
  }

  get viewPoint() {
    return this;
  }

  get groundLight() {
    return this.alive ? CONFIG.player.light : null;
  }

  squashAmount(clock) {
    if (!this.squash) return 0;
    const { hold, release } = this.squash.settings;
    const elapsed = clock - this.squash.startedAt;
    if (elapsed < hold) return 1;
    if (elapsed < hold + release) {
      const progress = (elapsed - hold) / release;
      return this.squash.settings.releaseEase === 'outBack' ? 1 - this.easeOutBack(progress) : 1 - progress;
    }
    return 0;
  }

  traceBody(ctx, clock, charge = null) {
    if (charge) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(charge.angle);
      ctx.scale(charge.along, charge.across);
      ctx.rotate(-charge.angle);
      ctx.translate(-this.x, -this.y);
    }
    this.traceSquashedBody(ctx, clock);
    if (charge) ctx.restore();
  }

  traceSquashedBody(ctx, clock) {
    ctx.beginPath();
    const amount = this.squashAmount(clock);
    if (amount === 0) {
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

  easeOutBack(t) {
    const c1 = CONFIG.heavyAttack.poseOvershoot;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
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
    this.look?.renderAura(ctx, this, clock);
    this.passive?.render(ctx, clock);
    const stunned = this.isStaggered(clock);
    ctx.save();
    this.renderFigure(ctx, clock, stunned);
    ctx.restore();
    this.healAura.render(ctx, this.x, this.y, this.radius, this.healGlowStrength());
    if (stunned) this.renderStagger(ctx, clock);
    this.heavyVisual.render(ctx, this, clock);
    this.pathSkill?.render(ctx, clock);
    this.ultimate?.render(ctx, clock);
    this.renderEffects(ctx, clock);
  }

  renderFigure(ctx, clock, stunned) {
    const charge = this.heavyVisual.bodyPose(this, clock);
    if (charge) ctx.translate(charge.offsetX, charge.offsetY);
    this.applyStunTransform(ctx, clock, stunned);
    ctx.globalAlpha = this.isDashInvincible(clock) ? 0.45 : 1;
    if (!this.unarmed) this.renderWeapon(ctx, clock);
    this.look?.renderBack(ctx, this, clock);
    ctx.fillStyle = clock < this.hitFlashUntil ? CONFIG.theme.hitFlash : this.color;
    ctx.strokeStyle = charge ? charge.color : CONFIG.player.outlineColor;
    ctx.lineWidth = charge ? charge.outlineWidth : CONFIG.player.outlineWidth;
    this.traceBody(ctx, clock, charge);
    ctx.fill();
    ctx.stroke();
    if (stunned) this.shadeBody(ctx, clock);
    this.look?.renderFront(ctx, this, clock);
    if (this.inStance(clock)) this.renderStanceOutline(ctx);
    if (!this.unarmed) this.renderWeaponFront(ctx, clock);
  }

  renderSilhouette(ctx, clock) {
    ctx.save();
    this.look?.renderBack(ctx, this, clock);
    ctx.fillStyle = this.color;
    ctx.strokeStyle = CONFIG.player.outlineColor;
    ctx.lineWidth = CONFIG.player.outlineWidth;
    this.traceBody(ctx, clock);
    ctx.fill();
    ctx.stroke();
    this.look?.renderFront(ctx, this, clock);
    this.renderWeaponFront(ctx, clock);
    ctx.restore();
  }

  get feedbackLift() {
    return 0;
  }

  get feedbackSpot() {
    return { x: this.x, y: this.y - this.radius - CONFIG.feedback.textLift - this.feedbackLift };
  }

  renderFeedback(ctx, clock) {
    if (!this.feedback || clock < this.feedback.startsAt || clock >= this.feedback.until) return;
    const remaining = (this.feedback.until - clock) / CONFIG.feedback.textDuration;
    ctx.save();
    ctx.globalAlpha = remaining;
    ctx.fillStyle = this.feedback.color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 3;
    ctx.font = `bold 20px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const { x, y } = this.feedbackSpot;
    const risen = y - (1 - remaining) * CONFIG.feedback.textRise;
    ctx.strokeText(this.feedback.text, x, risen);
    ctx.fillText(this.feedback.text, x, risen);
    ctx.restore();
  }

  renderStanceOutline(ctx) {
    const { width, offset, color } = CONFIG.defend.stanceOutline;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + offset, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  shadeBody(ctx, clock) {
    const { body } = CONFIG.combat.stun;
    const { shadeColor } = CONFIG.combat.staggerIndicator;
    const elapsed = this.stunElapsed(clock);
    const wave = 0.5 + 0.5 * Math.sin(Math.PI * 2 * body.outline.frequency * elapsed);
    ctx.save();
    ctx.globalAlpha = 1 - body.brightness;
    ctx.fillStyle = shadeColor;
    ctx.fill();
    ctx.globalAlpha = body.tint;
    ctx.fillStyle = this.stunColor;
    ctx.fill();
    ctx.globalAlpha = body.outline.minOpacity + (1 - body.outline.minOpacity) * wave;
    ctx.strokeStyle = this.stunColor;
    ctx.lineWidth = body.outline.width;
    ctx.stroke();
    ctx.restore();
  }

  applyStunTransform(ctx, clock, stunned) {
    const { body, onset, recovery } = CONFIG.combat.stun;
    let scale = 1;
    const sincePop = clock - this.recoverPopAt;
    if (sincePop >= 0 && sincePop < recovery.bounce.duration) {
      const progress = sincePop / recovery.bounce.duration;
      const rise = progress < 0.5 ? 1 - (1 - progress * 2) ** 2 : 1 - this.easeOutBack((progress - 0.5) * 2);
      scale = 1 + (recovery.bounce.peak - 1) * rise;
    }
    let angle = 0;
    let jitterX = 0;
    let jitterY = 0;
    if (stunned) {
      const elapsed = this.stunElapsed(clock);
      angle = (body.sway.degrees * Math.PI / 180) * Math.sin(Math.PI * 2 * body.sway.frequency * elapsed);
      const { amplitude, frequency, duration } = onset.jitter;
      const fade = Math.max(0, 1 - this.stunAge / duration);
      jitterX = amplitude * fade * Math.sin(Math.PI * 2 * frequency * this.stunAge);
      jitterY = amplitude * fade * Math.cos(Math.PI * 2 * frequency * this.stunAge * 1.3);
    }
    if (scale === 1 && angle === 0 && jitterX === 0 && jitterY === 0) return;
    ctx.translate(this.x + jitterX, this.y + jitterY);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.translate(-this.x, -this.y);
  }

  renderStagger(ctx, clock) {
    const { stun } = CONFIG.combat;
    const elapsed = this.stunElapsed(clock);
    const remaining = this.staggerDuration - elapsed;
    StunIndicator.renderStars(ctx, this.x, this.y, this.radius, stun.stars.count[this.staggerType], this.stunColor, elapsed, this.staggerDuration);
    const centerY = this.y + this.radius + stun.bar.offset + stun.bar.height / 2;
    StunIndicator.renderBar(ctx, this.x, centerY, stun.bar, remaining / this.staggerDuration, this.stunColor, remaining);
  }


  renderHeavyPreview(ctx, clock, world) {
    if (this.sheltered) return;
    this.lock?.render(ctx);
    this.skillAim?.render(ctx, this, world);
  }

  get farAway() {
    return false;
  }

  get rowMarks() {
    return null;
  }

  liftOf() {
    return 0;
  }

  renderFloor() {}

  renderSpeed() {}

  renderWind() {}

  renderBeasts() {}

  renderSigns() {}

  previewAttack() {}

  updatePreview() {}

  renderWeapon() {}

  renderWeaponFront() {}

  renderEffects() {}
}
