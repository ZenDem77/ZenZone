import { Player } from './Player.js';
import { CONFIG } from '../data/config.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { Sword } from './Sword.js';

export class MeleePlayer extends Player {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.swing = null;
    this.sweepSide = 1;
    this.sword = new Sword();
    this.heavyAttack = null;
  }

  wearWeapon(style) {
    this.sword.wear(style);
  }

  get attackConfig() {
    return this.classDef.attack;
  }

  get reach() {
    return this.radius + this.attackConfig.reach;
  }

  attack(clock, world) {
    world.sound('swipe');
    const halfArc = (this.attackConfig.arcDegrees * Math.PI) / 360;
    this.sweepSide = -this.sweepSide;
    this.swing = {
      startedAt: clock,
      fromAngle: this.aimAngle - halfArc * this.sweepSide,
      toAngle: this.aimAngle + halfArc * this.sweepSide,
      hit: new Set(),
      multiplier: this.passive?.takeSwing(clock, world) ?? 1,
    };
    this.sword.startSwing(clock, this.swing.fromAngle, this.swing.toAngle, this.stat('attackSpeed'));
    this.updateWeapon(clock, world);
  }

  swat(clock, angle) {
    this.slam(clock, angle, this.skillConfig.swat);
  }

  slam(clock, angle, { swingArc, recovery }) {
    const half = (swingArc * Math.PI) / 360;
    this.swing = null;
    this.sweepSide = -this.sweepSide;
    this.sword.startSwing(clock, angle - half * this.sweepSide, angle + half * this.sweepSide, recovery);
    this.startSquash(clock, angle, this.classDef.heavy.dash.landing);
  }

  sweepProgress(clock) {
    if (!this.swing) return 1;
    return Math.min(1, (clock - this.swing.startedAt) / this.attackConfig.sweepDuration);
  }

  bladeAngle(clock) {
    const { fromAngle, toAngle } = this.swing;
    return fromAngle + (toAngle - fromAngle) * this.sweepProgress(clock);
  }

  updateWeapon(clock, world) {
    this.sword.update(clock, this.isDefending());
    this.updateHeavySwing(clock, world);
    if (!this.swing || this.swing.done) return;
    const { fromAngle, hit } = this.swing;
    const current = this.bladeAngle(clock);
    const sweptDegrees = (Math.abs(current - fromAngle) * 180) / Math.PI;
    const facing = (fromAngle + current) / 2;
    for (const enemy of world.enemies) {
      if (!enemy.alive || hit.has(enemy)) continue;
      if (CombatSystem.circleInArc(this, facing, this.reach, sweptDegrees, enemy)) {
        hit.add(enemy);
        if (CombatSystem.resolveHit(this, enemy, { clock, world, multiplier: this.swing.multiplier }).outcome === 'hit') this.emitHitSparks(enemy, world);
      }
    }
    if (this.sweepProgress(clock) >= 1) this.swing.done = true;
  }

  emitHitSparks(enemy, world) {
    const sparks = this.attackConfig.sword.hitSparks;
    const direction = CombatSystem.directionBetween(enemy, this);
    world.effects.sparks(enemy.x + direction.x * enemy.radius, enemy.y + direction.y * enemy.radius, sparks.color, sparks);
  }

  heavyShape(world) {
    const { padding } = CONFIG.heavyAttack.meleePreview.lane;
    return { length: this.heavyTargetDistance(world), halfWidth: this.radius + padding / 2, fan: { reach: this.reach } };
  }

  onHeavyRelease(clock, world, release) {
    const heavy = this.classDef.heavy;
    const { dash, swing } = heavy;
    const angle = this.aimAngle;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const side = -this.sweepSide;
    this.sweepSide = side;
    this.swing = null;
    this.heavyAttack = { startedAt: clock, angle, multiplier: release.multiplier, hit: new Set(), landed: false, struck: false };
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + heavy.heavyRecovery);
    this.startForcedMove(clock, direction, { distance: this.heavyTargetDistance(world), duration: dash.duration, easePower: dash.easePower }, {
      heavyDash: { afterimagesLeft: dash.afterimages.count },
    });
    this.startSquash(clock, angle, dash.stretch, this.forcedMove);
    this.sword.startHeavy(clock, swing, dash.duration, angle, side);
    world.sound('heavySlash', CombatSystem.strengthSound(release.fraction));
  }

  updateHeavySwing(clock, world) {
    const state = this.heavyAttack;
    if (!state) return;
    if (this.isStaggered(clock)) {
      this.cancelHeavyAttack();
      return;
    }
    const { dash, swing } = this.classDef.heavy;
    const elapsed = clock - state.startedAt;
    if (!state.struck && elapsed >= dash.duration + swing.strike / 2 - CONFIG.loop.timeEpsilon) {
      state.struck = true;
      this.heavyStrike(clock, world);
    }
    if (elapsed >= dash.duration + swing.strike + swing.follow + swing.settle) this.heavyAttack = null;
  }

  resetMotion() {
    super.resetMotion();
    this.cancelHeavyAttack();
  }

  dropAttack() {
    super.dropAttack();
    this.cancelHeavyAttack();
  }

  cancelHeavyAttack() {
    this.heavyAttack = null;
    this.sword.cancelHeavy();
    if (this.forcedMove?.heavyDash) this.forcedMove = null;
  }

  heavyStrike(clock, world) {
    const { swing } = this.classDef.heavy;
    const state = this.heavyAttack;
    const { shockwave } = swing;
    world.effects.ring(this.x, this.y, this.classDef.heavy.color, {
      startRadius: shockwave.startRadius,
      endRadius: this.reach + shockwave.extraRadius,
      duration: shockwave.duration,
      lineWidth: shockwave.lineWidth,
    });
    world.camera.zoomPunch(swing.zoom);
    world.camera.shake(swing.shake);
    world.sound('heavyLand');
    world.water.splash('heavy', { x: this.x + Math.cos(state.angle) * this.radius, y: this.y + Math.sin(state.angle) * this.radius }, world);
    for (const enemy of world.enemies) {
      if (!enemy.alive || state.hit.has(enemy)) continue;
      if (!CombatSystem.circleInArc(this, state.angle, this.reach, swing.arcDegrees, enemy)) continue;
      state.hit.add(enemy);
      this.heavyHit(enemy, CombatSystem.directionBetween(this, enemy), clock, world);
    }
  }

  updateHeavyDash(move, clock, world) {
    const state = this.heavyAttack;
    if (!state) return;
    const { dash } = this.classDef.heavy;
    const laneHalf = this.radius + dash.lanePadding / 2;
    for (const enemy of world.enemies) {
      if (!enemy.alive || state.hit.has(enemy)) continue;
      if (!CombatSystem.anyPart(enemy, (part) => this.distanceToPath(move, part) < laneHalf + part.radius)) continue;
      state.hit.add(enemy);
      this.heavyHit(enemy, this.laneKnockbackDirection(move, enemy), clock, world);
    }
    this.dropHeavyAfterimages(move, world);
  }

  distanceToPath(move, point) {
    const along = Math.min(Math.max((point.x - move.from.x) * move.direction.x + (point.y - move.from.y) * move.direction.y, 0), move.traveled);
    const closest = this.pointAlong(move, along);
    return Math.hypot(point.x - closest.x, point.y - closest.y);
  }

  heavyHit(enemy, knockbackDirection, clock, world) {
    const { hit, firstHit } = this.classDef.heavy.dash;
    const { color } = this.classDef.heavy;
    const state = this.heavyAttack;
    const result = CombatSystem.resolveHit(this, enemy, { attackType: 'heavy', clock, world, multiplier: state.multiplier });
    if (result.outcome !== 'hit') return;
    world.effects.ring(enemy.x, enemy.y, color, hit.ring);
    world.effects.sparks(enemy.x, enemy.y, color, hit.sparks);
    if (enemy.alive) enemy.applyKnockback(knockbackDirection, hit.knockback);
    if (state.landed) return;
    state.landed = true;
    this.healOnHeavy();
    world.playHeavyImpact(firstHit);
  }

  healOnHeavy() {
    const { healShare } = this.heavy.settings;
    if (!healShare) return;
    this.heal(this.maxHp * healShare);
    this.startHealGlow();
  }

  laneKnockbackDirection(move, enemy) {
    const { direction } = move;
    const along = (enemy.x - move.from.x) * direction.x + (enemy.y - move.from.y) * direction.y;
    let side = this.normalize(enemy.x - (move.from.x + direction.x * along), enemy.y - (move.from.y + direction.y * along));
    if (side.x === 0 && side.y === 0) side = { x: -direction.y, y: direction.x };
    const { forwardShare } = this.classDef.heavy.dash.hit.knockback;
    return this.normalize(side.x + direction.x * forwardShare, side.y + direction.y * forwardShare);
  }

  dropHeavyAfterimages(move, world) {
    const { afterimages } = this.classDef.heavy.dash;
    const state = move.heavyDash;
    while (state.afterimagesLeft > 0) {
      const index = afterimages.count - state.afterimagesLeft + 1;
      const mark = (move.distance * index) / (afterimages.count + 1);
      if (move.traveled < mark - CONFIG.loop.timeEpsilon) return;
      const point = this.pointAlong(move, mark);
      world.effects.afterimage(point.x, point.y, this.radius, this.classDef.heavy.color, afterimages);
      state.afterimagesLeft--;
    }
  }

  onForcedMoveEnd(move, clock, world) {
    if (!move.heavyDash) return;
    this.updateHeavyDash(move, clock, world);
    this.startSquash(clock, Math.atan2(move.direction.y, move.direction.x), this.classDef.heavy.dash.landing);
  }

  onDefendSuccess(attacker, clock, world) {
    const { spark } = this.attackConfig.sword.parry;
    const center = this.sword.center(this, clock);
    this.sword.flash(clock);
    world.effects.sparks(center.x, center.y, spark.color, spark);
    this.showFeedback('Parry!', CONFIG.theme.telegraph.gold, clock);
    world.sound('parry');
    if (attacker.alive) {
      CombatSystem.resolveHit(this, attacker.caller ?? attacker, { attackType: 'parry', clock, world });
      attacker.applyParryStagger?.();
    }
    const { push } = this.skillConfig;
    const direction = CombatSystem.directionBetween(attacker, this);
    this.guard(clock, push.invincibility);
    this.startForcedMove(clock, direction, push, { skid: true });
    this.startSquash(clock, Math.atan2(direction.y, direction.x), push.squash);
    world.playDefenseFeedback(this, true);
  }

  onForcedMoveProgress(move, world, clock) {
    if (move.heavyDash) {
      this.updateHeavyDash(move, clock, world);
      return;
    }
    if (!move.skid) return;
    move.skid = false;
    const back = Math.atan2(-move.direction.y, -move.direction.x);
    const x = this.x - move.direction.x * this.radius;
    const y = this.y - move.direction.y * this.radius;
    world.effects.skidSparks(x, y, back, CONFIG.theme.telegraph.gold, this.skillConfig.push.sparks);
  }

  renderHeavyPreview(ctx, clock, world) {
    this.heavyVisual.renderMeleePreview(ctx, this, clock, world);
    super.renderHeavyPreview(ctx, clock, world);
  }

  previewAttack(clock) {
    const halfArc = this.sword.halfArc();
    this.sweepSide = -this.sweepSide;
    this.sword.startSwing(clock, this.aimAngle - halfArc * this.sweepSide, this.aimAngle + halfArc * this.sweepSide, this.stat('attackSpeed'));
  }

  updatePreview(clock) {
    this.sword.update(clock, false);
  }

  renderWeapon(ctx, clock) {
    this.sword.renderArea(ctx, this, clock);
  }

  renderWeaponFront(ctx, clock) {
    this.sword.renderTrail(ctx, this, clock);
    this.sword.render(ctx, this, clock);
  }
}
