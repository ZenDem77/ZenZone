import { CONFIG } from '../data/config.js';
import { CueRing } from '../ui/CueRing.js';

export class ProjectileView {
  constructor(projectile) {
    this.projectile = projectile;
  }

  render(ctx) {
    ctx.fillStyle = this.projectile.color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.projectile.x, this.projectile.y, this.projectile.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (this.projectile.flashing) {
      CueRing.render(ctx, this.projectile.x, this.projectile.y, this.projectile.radius, CONFIG.theme.telegraph[this.projectile.attackType], this.projectile.cueRemaining);
    }
  }
}
