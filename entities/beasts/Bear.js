import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { Beast } from './Beast.js';

export class Bear extends Beast {
  constructor(kind, options) {
    super(kind, options);
    this.sweep = null;
  }

  range(pack) {
    return this.settings.strike.range * pack.boost.reach;
  }

  land(prey, clock, world, pack) {
    const { arc, multiplier, sideShare, sound } = this.settings.strike;
    const range = this.range(pack);
    const angle = Math.atan2(prey.y - this.y, prey.x - this.x);
    this.sweep = { startedAt: clock, angle, range, half: (arc * Math.PI) / 360 };
    world.sound(sound, { at: this });
    world.enemies
      .filter((enemy) => pack.canStrike(enemy) && CombatSystem.circleInArc(this, angle, range, arc, enemy))
      .forEach((enemy) => this.hit(enemy, enemy === prey ? multiplier : multiplier * sideShare, clock, world, pack));
  }

  touch(prey, pack) {
    return super.touch(prey, pack) + (this.range(pack) - this.settings.strike.range) * 0.6;
  }

  renderStrike(ctx, clock) {
    if (!this.sweep) return;
    const { color, life, width, marks, gap, opacity } = this.settings.strike.sweep;
    const share = (clock - this.sweep.startedAt) / life;
    if (share < 0 || share >= 1) return;
    const { angle, range, half } = this.sweep;
    const head = -half + half * 2 * (1 - (1 - share) ** 2);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.globalAlpha *= opacity * (1 - share ** 2);
    for (let mark = 0; mark < marks; mark++) {
      const radius = range * (1 - mark * gap);
      const start = Math.max(-half, head - half * (1.1 - share * 0.5));
      for (const [tone, scale] of [[CONFIG.player.outlineColor, 1], [color, 0.62]]) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = width * scale * (1 - share * 0.7) * (1 - mark * 0.14);
        ctx.beginPath();
        ctx.arc(0, 0, radius, start, head);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
