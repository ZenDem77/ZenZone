import { Player } from './Player.js';
import { CONFIG } from '../data/config.js';
import { Arrow } from './Arrow.js';
import { Bow } from './Bow.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { ScreenFlashEffect } from '../effects/ScreenFlashEffect.js';
import { SpeedLinesEffect } from '../effects/SpeedLinesEffect.js';

export class RangedPlayer extends Player {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.bow = new Bow();
  }

  wearWeapon(style) {
    this.bow.wear(style);
  }

  attack(clock, world) {
    world.sound('bowDraw');
    this.bow.startDraw(clock, this.stat('attackSpeed'));
  }

  updateWeapon(clock, world) {
    const { bow } = this;
    bow.setCharge(this.heavy.charging ? this.heavy.fraction(clock) : null);
    if (this.heavy.charging && bow.drawing) bow.cancel();
    if (bow.drawing && (this.isDashing(clock) || this.isStaggered(clock))) {
      bow.cancel();
      this.nextAttackAt = clock;
      return;
    }
    if (!bow.isReadyToRelease(clock)) return;
    bow.release();
    world.sound('bowShot');
    const spawn = bow.arrowSpawn(this.x, this.y, this.aimAngle);
    const pierce = this.pathSkill?.arrowPierce(clock) ?? null;
    world.projectiles.push(new Arrow({ x: spawn.x, y: spawn.y, angle: this.aimAngle, owner: this, color: pierce ? this.pathSkill.settings.color : this.accent, pierce }));
  }

  onHeavyRelease(clock, world, release) {
    const heavy = this.classDef.heavy;
    const angle = this.aimAngle;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const back = { x: -direction.x, y: -direction.y };
    const strength = heavy.effectStrength.min + (heavy.effectStrength.max - heavy.effectStrength.min) * release.fraction;
    const scale = 1 + (heavy.arrow.maxScale - 1) * release.fraction;
    const spawn = this.bow.heavySpawn(this.x, this.y, angle, release.fraction);
    world.projectiles.push(new Arrow({ x: spawn.x, y: spawn.y, angle, owner: this, color: this.accent, heavySettings: this.heavy.settings, heavy: { scale, multiplier: release.multiplier, strength } }));
    this.bow.releaseHeavy(clock, release.fraction, strength);
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + heavy.heavyRecovery);
    this.playHeavyLaunch(clock, world, angle, strength);
    this.startForcedMove(clock, back, { ...heavy.recoil, distance: heavy.recoil.distance * strength });
    world.camera.kick(back, { ...heavy.kick, distance: heavy.kick.distance * strength });
    world.camera.zoomPunch({ ...heavy.zoom, peak: 1 + (heavy.zoom.peak - 1) * strength });
    world.sound('heavyShot', CombatSystem.strengthSound(release.fraction));
  }

  playHeavyLaunch(clock, world, angle, strength) {
    const heavy = this.classDef.heavy;
    const { launch } = heavy;
    const muzzle = { x: this.x + Math.cos(angle) * this.bow.settings.radius, y: this.y + Math.sin(angle) * this.bow.settings.radius };
    world.playHeavyImpact({ hitStop: launch.hitStop * strength, shake: { ...heavy.shake, magnitude: heavy.shake.magnitude * strength } });
    world.effects.addScreen(new ScreenFlashEffect({ ...launch.flash, opacity: launch.flash.opacity * strength }));
    world.effects.ring(muzzle.x, muzzle.y, heavy.color, { ...launch.ring, endRadius: launch.ring.startRadius + (launch.ring.endRadius - launch.ring.startRadius) * strength });
    const count = Math.max(launch.sparks.colors.length, Math.round(launch.sparks.count * strength));
    launch.sparks.colors.forEach((color, index) => {
      const share = Math.round(count / launch.sparks.colors.length) + (index === 0 ? count % launch.sparks.colors.length : 0);
      world.effects.fanSparks(muzzle.x, muzzle.y, angle, color, { ...launch.sparks, count: share });
    });
    world.effects.add(new SpeedLinesEffect(muzzle.x, muzzle.y, angle, this.heavy.settings.range, launch.speedLines, strength));
  }

  resetMotion() {
    super.resetMotion();
    this.dropAttack();
    this.bow.heavyRelease = null;
  }

  dropAttack() {
    super.dropAttack();
    this.bow.cancel();
    this.bow.setCharge(null);
  }

  onDefendSuccess(attacker, clock, world) {
    this.showFeedback('Evade!', CONFIG.theme.telegraph.gold, clock);
    world.sound('evade');
    world.startTimeSlow(clock, this.skillConfig.slowDuration, this.skillConfig.slowFactor, attacker);
    const { slide } = this.skillConfig;
    this.guard(clock, slide.invincibility);
    world.effects.ghost(this.x, this.y, this.radius, this.accent, slide.ghost);
    this.startForcedMove(clock, this.slideDirection(attacker, world), slide, { afterimagesLeft: slide.afterimages.count });
    world.playDefenseFeedback(this, false);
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
      world.effects.ghost(point.x, point.y, this.radius, this.accent, afterimages);
      move.afterimagesLeft--;
    }
  }

  previewAttack(clock) {
    if (!this.bow.drawing) this.bow.startDraw(clock, this.stat('attackSpeed'));
  }

  updatePreview(clock) {
    if (this.bow.isReadyToRelease(clock)) this.bow.release();
  }

  renderWeaponFront(ctx, clock) {
    this.bow.render(ctx, this.x, this.y, this.aimAngle, clock);
  }
}
