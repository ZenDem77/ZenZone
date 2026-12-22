import { CONFIG } from '../data/config.js';

export class CueFocusSystem {
  constructor() {
    this.amount = 0;
  }

  get opacity() {
    return this.amount * CONFIG.feel.cueFocus.opacity;
  }

  isCued(world) {
    const view = world.camera.visibleBounds();
    const inView = ({ x, y }) => x > view.left && x < view.right && y > view.top && y < view.bottom;
    return world.enemies.some((enemy) => enemy.alive && enemy.isFlashing() && inView(enemy))
      || world.projectiles.some((projectile) => projectile.flashing && inView(projectile));
  }

  update(realDt, world) {
    const { fadeIn, fadeOut } = CONFIG.feel.cueFocus;
    const step = this.isCued(world) ? realDt / fadeIn : -realDt / fadeOut;
    this.amount = Math.min(1, Math.max(0, this.amount + step));
  }
}
