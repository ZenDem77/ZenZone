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
    if (bow.drawing && (this.isDashing(clock) || this.isStaggered(clock))) {
      bow.cancel();
      this.nextAttackAt = clock;
      return;
    }
    if (!bow.isReadyToRelease(clock)) return;
    bow.release();
    world.sound('bowShot');
    const spawn = bow.arrowSpawn(this.x, this.y, this.aimAngle);
    world.projectiles.push(new Arrow({ x: spawn.x, y: spawn.y, angle: this.aimAngle, owner: this, color: this.classDef.color }));
  }

  onDefendSuccess(attacker, clock, world) {
    this.showFeedback('Evade!', CONFIG.theme.telegraph.gold, clock);
    world.sound('evade');
    world.startTimeSlow(clock, this.skillConfig.slowDuration, this.skillConfig.slowFactor, attacker);
    const { slide } = this.skillConfig;
    this.guard(clock, slide.invincibility);
    world.effects.ghost(this.x, this.y, this.radius, this.classDef.color, slide.ghost);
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
      world.effects.ghost(point.x, point.y, this.radius, this.classDef.color, afterimages);
      move.afterimagesLeft--;
    }
  }

  renderWeaponFront(ctx, clock) {
    this.bow.render(ctx, this.x, this.y, this.aimAngle, clock, this.classDef.color);
  }
}
