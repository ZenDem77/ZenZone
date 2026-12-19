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

  get attackConfig() {
    return this.classDef.attack;
  }

  get reach() {
    return this.radius + this.attackConfig.reach;
  }

  attack(clock, world) {
    world.events.sound('swordSwing');
    const halfArc = (this.attackConfig.arcDegrees * Math.PI) / 360;
    this.sweepSide = -this.sweepSide;
    this.swing = {
      startedAt: clock,
      fromAngle: this.aimAngle - halfArc * this.sweepSide,
      toAngle: this.aimAngle + halfArc * this.sweepSide,
      hit: new Set(),
    };
    this.sword.startSwing(clock, this.swing.fromAngle, this.swing.toAngle, this.stat('attackSpeed'));
    this.updateWeapon(clock, world);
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
    for (const enemy of world.foesOf(this)) {
      if (!enemy.alive || hit.has(enemy)) continue;
      if (CombatSystem.circleInArc(this, facing, this.reach, sweptDegrees, enemy)) {
        hit.add(enemy);
        if (CombatSystem.resolveHit(this, enemy, { clock, world }).outcome === 'hit') world.events.emit('swordHit', { player: this, enemy });
      }
    }
    if (this.sweepProgress(clock) >= 1) this.swing.done = true;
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
    world.events.sound('swordSwing');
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

  cancelHeavyAttack() {
    this.heavyAttack = null;
    this.sword.cancelHeavy();
    if (this.forcedMove?.heavyDash) this.forcedMove = null;
  }

  heavyStrike(clock, world) {
    const { swing } = this.classDef.heavy;
    const state = this.heavyAttack;
    world.events.emit('meleeHeavyStrike', { player: this });
    for (const enemy of world.foesOf(this)) {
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
    for (const enemy of world.foesOf(this)) {
      if (!enemy.alive || state.hit.has(enemy)) continue;
      if (this.distanceToPath(move, enemy) >= laneHalf + enemy.radius) continue;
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
    const state = this.heavyAttack;
    const result = CombatSystem.resolveHit(this, enemy, { attackType: 'heavy', clock, world, multiplier: state.multiplier });
    if (result.outcome !== 'hit') return;
    world.events.emit('meleeHeavyHit', { player: this, enemy });
    if (enemy.alive && !world.isPlayer(enemy)) enemy.applyKnockback(knockbackDirection, hit.knockback);
    if (state.landed) return;
    state.landed = true;
    world.events.emit('heavyImpact', { ...firstHit, player: this });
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
      world.events.emit('meleeHeavyAfterimage', { player: this, x: point.x, y: point.y });
      state.afterimagesLeft--;
    }
  }

  onForcedMoveEnd(move, clock, world) {
    if (!move.heavyDash) return;
    this.updateHeavyDash(move, clock, world);
    this.startSquash(clock, Math.atan2(move.direction.y, move.direction.x), this.classDef.heavy.dash.landing);
  }

  onDefendSuccess(attacker, clock, world) {
    this.sword.flash(clock);
    world.events.emit('parry', { player: this, clock });
    this.showFeedback('Parry!', CONFIG.theme.telegraph.gold, clock);
    world.events.sound('parry');
    if (attacker.alive) {
      CombatSystem.resolveHit(this, attacker, { attackType: 'parry', clock, world });
      attacker.applyParryStagger?.(clock, world);
    }
    const { push } = this.skillConfig;
    const direction = CombatSystem.directionBetween(attacker, this);
    this.guard(clock, push.invincibility);
    this.startForcedMove(clock, direction, push, { skid: true });
    this.startSquash(clock, Math.atan2(direction.y, direction.x), push.squash);
    world.events.emit('defense', { player: this, slowMo: true });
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
    world.events.emit('parrySkid', { player: this, x, y, angle: back });
  }

  previewAttack(clock) {
    const halfArc = this.sword.halfArc();
    this.sweepSide = -this.sweepSide;
    this.sword.startSwing(clock, this.aimAngle - halfArc * this.sweepSide, this.aimAngle + halfArc * this.sweepSide, this.stat('attackSpeed'));
  }

  updatePreview(clock) {
    this.sword.update(clock, false);
  }
}
