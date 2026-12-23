import { ShapePainter } from '../../render/ShapePainter.js';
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
    const dx = enemy.x - this.origin.x;
    const dy = enemy.y - this.origin.y;
    const along = dx * Math.cos(this.angle) + dy * Math.sin(this.angle);
    const across = Math.abs(dy * Math.cos(this.angle) - dx * Math.sin(this.angle));
    return along > -enemy.radius && along < this.settings.length + enemy.radius && across < this.settings.width / 2 + enemy.radius;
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
