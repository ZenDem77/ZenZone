import { Easing } from '../Easing.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { UltimateArt } from './UltimateArt.js';

const UP = -Math.PI / 2;

export class DawnArt extends UltimateArt {
  traceMark(ctx, size) {
    UltimateArt.traceStar(ctx, [[UP, size * 0.62], [0, size * 0.55], [-UP, size * 1.5], [Math.PI, size * 0.55]], size * 0.05);
  }

  traceSword(ctx, length) {
    const width = length * 0.075;
    ctx.beginPath();
    [[0, 0], [width, -length * 0.16], [width * 0.8, -length * 0.7], [width * 3, -length * 0.74], [width * 3, -length * 0.785], [width * 0.45, -length * 0.785], [width * 0.45, -length], [0, -length * 1.05]]
      .flatMap(([x, y], index, half) => [[x, y], ...(index === half.length - 1 ? [...half].reverse().map(([a, b]) => [-a, b]) : [])])
      .forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
  }

  renderSword(ctx, x, y, length, opacity) {
    if (opacity <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity;
    ctx.lineJoin = 'round';
    this.traceSword(ctx, length);
    ctx.strokeStyle = this.colors.deep;
    ctx.lineWidth = length * 0.035;
    ctx.stroke();
    ctx.fillStyle = this.colors.core;
    ctx.fill();
    ctx.strokeStyle = this.colors.mid;
    ctx.lineWidth = length * 0.014;
    ctx.beginPath();
    ctx.moveTo(0, -length * 0.08);
    ctx.lineTo(0, -length * 0.68);
    ctx.stroke();
    ctx.restore();
  }

  renderGround(ctx, share) {
    const { x, y } = this.ultimate.center;
    const { radius } = this.settings;
    GlowDisc.render(ctx, x, y, radius * 1.2 * Easing.out(Math.min(1, share * 2)), this.colors.mid, 0.5 * share);
  }

  renderPillar(ctx, width, color, opacity) {
    const { x, y } = this.ultimate.center;
    const light = ctx.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
    light.addColorStop(0, `${color}00`);
    light.addColorStop(0.5, color);
    light.addColorStop(1, `${color}00`);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(x - width / 2, y - 1000);
    ctx.lineTo(x + width / 2, y - 1000);
    ctx.lineTo(x + width / 2, y);
    ctx.ellipse(x, y, width / 2, width / 6, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderStrikes(ctx, share) {
    this.renderRibbons(ctx, share);
    const { swords, swordLength, fall } = this.settings.art;
    const { x, y } = this.ultimate.center;
    const { radius } = this.settings;
    for (let index = 0; index < swords; index++) {
      const age = (share - (index / swords) * 0.55) / 0.16;
      if (age <= 0) continue;
      const angle = index * 2.4;
      const px = x + Math.cos(angle) * radius * 0.72;
      const py = y + Math.sin(angle) * radius * 0.55;
      const drop = 1 - Easing.in(Math.min(1, age));
      this.renderSword(ctx, px, py - drop * fall * 0.6, swordLength * 0.3, Math.min(1, age * 2));
    }
    const giant = (share - 0.62) / 0.38;
    if (giant > 0) this.renderSword(ctx, x, y - fall * (1 - Easing.in(giant)), swordLength, Math.min(1, giant * 3));
  }

  renderFinish(ctx, age) {
    const { x, y } = this.ultimate.center;
    const { swordLength, burstLife, pillar } = this.settings.art;
    const fade = Math.max(0, 1 - age / burstLife);
    const width = pillar * (0.4 + fade);
    this.renderPillar(ctx, width * 3, this.colors.mid, fade * 0.6);
    this.renderPillar(ctx, width * 1.4, this.colors.core, fade);
    this.renderSword(ctx, x, y, swordLength, fade);
    this.renderBurst(ctx, age, this.settings.radius);
  }
}
