import { Player } from './Player.js';
import { CONFIG } from '../data/config.js';
import { Projectile } from './Projectile.js';

export class RangedPlayer extends Player {
  get attackConfig() {
    return this.classDef.attack;
  }

  attack(clock, world) {
    world.sound('bowShot');
    const { projectileSpeed, projectileRadius, projectileRange, barrelLength } = this.attackConfig;
    const muzzle = this.radius + barrelLength;
    world.projectiles.push(new Projectile({
      x: this.x + Math.cos(this.aimAngle) * muzzle,
      y: this.y + Math.sin(this.aimAngle) * muzzle,
      angle: this.aimAngle,
      speed: projectileSpeed,
      radius: projectileRadius,
      lifetime: projectileRange / projectileSpeed,
      owner: this,
      hits: 'enemies',
      color: this.classDef.color,
    }));
  }

  onDefendSuccess(attacker, clock, world) {
    this.showFeedback('Evade!', CONFIG.theme.telegraph.gold, clock);
    world.sound('evade');
    world.startTimeSlow(clock, this.skillConfig.slowDuration, this.skillConfig.slowFactor);
    world.playDefenseFeedback(this, false);
  }

  renderWeapon(ctx) {
    const { barrelLength, barrelWidth } = this.attackConfig;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.aimAngle);
    ctx.fillStyle = CONFIG.theme.weapon;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 4;
    ctx.fillRect(0, -barrelWidth / 2, this.radius + barrelLength, barrelWidth);
    ctx.strokeRect(0, -barrelWidth / 2, this.radius + barrelLength, barrelWidth);
    ctx.restore();
  }
}
