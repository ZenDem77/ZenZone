import { StatSystem } from '../../systems/StatSystem.js';
import { ClassPassive } from './ClassPassive.js';

export class ZephyrDraw extends ClassPassive {
  attach() {
    const { attackSpeed, moveSpeedBonus, name } = this.settings;
    StatSystem.addModifier(this.player, { stat: 'attackSpeed', type: 'flat', value: attackSpeed - this.player.classDef.stats.attackSpeed, source: name });
    if (moveSpeedBonus) StatSystem.addModifier(this.player, { stat: 'moveSpeed', type: 'percent', value: moveSpeedBonus, source: name });
  }

  detach() {
    StatSystem.removeSource(this.player, this.settings.name);
  }

  render(ctx, clock) {
    const { wisps, color } = this.settings;
    const { x, y, nextAttackAt } = this.player;
    const strength = Math.max(0, Math.min(1, (nextAttackAt + wisps.linger - clock) / wisps.linger));
    if (strength <= 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = wisps.line;
    ctx.lineCap = 'round';
    ctx.globalAlpha = wisps.opacity * strength;
    for (let index = 0; index < wisps.count; index++) {
      const start = clock * wisps.spin + (index / wisps.count) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x, y, wisps.radius + index * 3, start, start + wisps.arc);
      ctx.stroke();
    }
    ctx.restore();
  }
}
