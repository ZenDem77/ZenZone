import { Player } from './Player.js';
import { CONFIG } from '../data/config.js';
import { Arrow } from './Arrow.js';
import { Bow } from './Bow.js';
import { CombatSystem } from '../systems/CombatSystem.js';

export class RangedPlayer extends Player {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.bow = new Bow();
  }

  attack(clock) {
    this.bow.startDraw(clock, this.stat('attackSpeed'));
  }

  updateWeapon(clock, world) {
    const { bow } = this;
    bow.setCharge(this.heavy.charging ? this.heavy.fraction(clock) : this.commit ? this.commit.result.fraction : null);
    if (this.heavy.charging && bow.drawing) bow.cancel();
    if (bow.drawing && (this.isDashing(clock) || this.isStaggered(clock))) {
      bow.cancel();
      this.nextAttackAt = clock;
      return;
    }
    if (!bow.isReadyToRelease(clock)) return;
    bow.release();
    world.events.sound('bowShot');
    const spawn = bow.arrowSpawn(this.x, this.y, this.aimAngle);
    world.projectiles.push(new Arrow({ x: spawn.x, y: spawn.y, angle: this.aimAngle, owner: this, color: this.classDef.color }));
  }

  onHeavyRelease(clock, world, release) {
    const heavy = this.classDef.heavy;
    const angle = this.aimAngle;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const back = { x: -direction.x, y: -direction.y };
    const strength = heavy.effectStrength.min + (heavy.effectStrength.max - heavy.effectStrength.min) * release.fraction;
    const scale = 1 + (heavy.arrow.maxScale - 1) * release.fraction;
    const spawn = this.bow.heavySpawn(this.x, this.y, angle, release.fraction);
    world.projectiles.push(new Arrow({ x: spawn.x, y: spawn.y, angle, owner: this, color: this.classDef.color, heavy: { scale, multiplier: release.multiplier, strength } }));
    this.bow.releaseHeavy(clock, release.fraction, strength);
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + heavy.heavyRecovery);
    world.events.emit('heavyImpact', { player: this, hitStop: heavy.launch.hitStop * strength, shake: { ...heavy.shake, magnitude: heavy.shake.magnitude * strength } });
    world.events.emit('bowHeavyLaunch', { player: this, angle, strength });
    this.startForcedMove(clock, back, { ...heavy.recoil, distance: heavy.recoil.distance * strength });
    world.events.sound('bowShot');
  }

  resetMotion() {
    super.resetMotion();
    this.bow.cancel();
    this.bow.setCharge(null);
    this.bow.heavyRelease = null;
  }

  onDefendSuccess(attacker, clock, world) {
    this.showFeedback('Evade!', CONFIG.theme.telegraph.gold, clock);
    world.events.sound('evade');
    world.startTimeSlow(clock, this.skillConfig.slowDuration, this.skillConfig.slowFactor, attacker);
    const { slide } = this.skillConfig;
    this.guard(clock, slide.invincibility);
    world.events.emit('evade', { player: this });
    this.startForcedMove(clock, this.slideDirection(attacker, world), slide, { afterimagesLeft: slide.afterimages.count });
    world.events.emit('defense', { player: this, slowMo: false });
  }

  slideDirection(attacker, world) {
    const { sideShare, awayShare, distance, blockedDistance } = this.skillConfig.slide;
    const away = CombatSystem.directionBetween(attacker, this);
    const sides = [1, -1].map((sign) => {
      const side = { x: -away.y * sign, y: away.x * sign };
      const direction = this.normalize(side.x * sideShare + away.x * awayShare, side.y * sideShare + away.y * awayShare);
      return {
        direction,
        free: this.freeDistance(direction, distance, world),
        input: this.moveInput.x * side.x + this.moveInput.y * side.y,
      };
    });
    const open = sides.filter((option) => option.free >= blockedDistance);
    if (open.length === 0) return away;
    const chosen = open.find((option) => option.input > CONFIG.loop.timeEpsilon)
      ?? open.reduce((best, option) => (option.free > best.free ? option : best));
    return chosen.direction;
  }

  onForcedMoveProgress(move, world) {
    const { afterimages } = this.skillConfig.slide;
    while (move.afterimagesLeft > 0) {
      const mark = (afterimages.count - move.afterimagesLeft + 1) * afterimages.spacing;
      if (move.traveled < mark - CONFIG.loop.timeEpsilon) return;
      const point = this.pointAlong(move, mark);
      world.events.emit('evadeAfterimage', { player: this, x: point.x, y: point.y });
      move.afterimagesLeft--;
    }
  }

  previewAttack(clock) {
    if (!this.bow.drawing) this.bow.startDraw(clock, this.stat('attackSpeed'));
  }

  updatePreview(clock) {
    if (this.bow.isReadyToRelease(clock)) this.bow.release();
  }
}
