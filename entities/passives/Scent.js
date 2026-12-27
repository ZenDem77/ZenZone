import { ReaperArt } from '../../effects/reaper/ReaperArt.js';
import { WoundSystem } from '../../systems/WoundSystem.js';
import { ClassPassive } from './ClassPassive.js';

export class Scent extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.clocks = new WeakMap();
  }

  wounded(world) {
    return world.enemies.filter((enemy) => enemy.alive && WoundSystem.isOpen(enemy));
  }

  updateRealtime(realDt, world) {
    for (const enemy of this.wounded(world)) {
      const left = (this.clocks.get(enemy) ?? 0) - realDt;
      this.clocks.set(enemy, left > 0 ? left : this.settings.drip);
      if (left <= 0) ReaperArt.drip(enemy, world);
    }
  }

  render(ctx, view, world) {
    const { reach, inset, size, ink, color, opacity } = this.settings.marks;
    for (const enemy of this.wounded(world)) {
      const inside = enemy.x > view.left && enemy.x < view.right && enemy.y > view.top && enemy.y < view.bottom;
      const gap = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
      if (inside || gap > reach) continue;
      const x = Math.min(view.right - inset, Math.max(view.left + inset, enemy.x));
      const y = Math.min(view.bottom - inset, Math.max(view.top + inset, enemy.y));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(enemy.y - y, enemy.x - x));
      ctx.globalAlpha *= opacity;
      ctx.beginPath();
      ctx.moveTo(size * 1.5, 0);
      ctx.quadraticCurveTo(0, -size * 0.35, -size * 0.35, -size * 0.8);
      ctx.arc(-size * 0.45, 0, size * 0.8, -Math.PI / 2, Math.PI / 2, true);
      ctx.quadraticCurveTo(0, size * 0.35, size * 1.5, 0);
      ctx.fillStyle = color;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
  }
}
