import { Player } from './Player.js';
import { CONFIG } from '../data/config.js';
import { CombatSystem } from '../systems/CombatSystem.js';

export class EvadePlayer extends Player {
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
}
