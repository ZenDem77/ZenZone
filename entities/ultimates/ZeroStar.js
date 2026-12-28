import { ShapePainter } from '../../render/ShapePainter.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { Ultimate } from './Ultimate.js';

export class ZeroStar extends Ultimate {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.marked = [];
  }

  covers(enemy) {
    return CombatSystem.circleInLane(this.origin, this.angle, this.settings, enemy);
  }

  land(clock, world) {
    this.marked = [];
    super.land(clock, world);
  }

  affect(enemy) {
    enemy.applyVulnerable(this.settings.vulnerable, this.settings.duration);
    this.marked.push(enemy);
  }

  update() {
    this.marked = this.marked.filter((enemy) => enemy.alive && enemy.vulnerableBonus > 0);
  }

  render(ctx, clock) {
    const { mark } = this.settings;
    for (const enemy of this.marked) {
      ctx.save();
      ctx.translate(enemy.x, enemy.y - enemy.radius - mark.lift);
      ShapePainter.draw(ctx, mark.parts, mark.size, clock);
      ctx.restore();
    }
  }
}
