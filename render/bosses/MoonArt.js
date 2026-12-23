import { GlowDisc } from '../../effects/GlowDisc.js';

const TAU = Math.PI * 2;

export class MoonArt {
  static crescent(ctx, size) {
    ctx.beginPath();
    ctx.arc(0, 0, size, -1.95, 1.95);
    ctx.quadraticCurveTo(size * 0.95, 0, size * Math.cos(1.95), -size * Math.sin(1.95));
    ctx.closePath();
  }

  static under(ctx, boss, { x, y }) {
    const { radius, kit } = boss;
    if (boss.tierId === 'qyrie') {
      const { drop, opacity } = kit.shadow;
      ctx.save();
      ctx.globalAlpha *= opacity;
      ctx.fillStyle = '#0c0818';
      ctx.beginPath();
      ctx.ellipse(x, y + radius + drop, radius * 1.15, radius * 0.36, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    GlowDisc.render(ctx, x, y, radius * 2.1, kit.colors.glow, 0.4);
    MoonArt.orbit(ctx, boss, x, y, (depth) => depth < 0);
  }

  static over(ctx, boss, { x, y }) {
    const { radius, time } = boss;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= 0.3;
    ctx.fillStyle = '#1d1238';
    for (const [dx, dy, size] of [[-0.62, -0.42, 0.13], [0.6, 0.52, 0.16], [-0.5, 0.6, 0.09], [0.66, -0.5, 0.08]]) {
      ctx.beginPath();
      ctx.arc(dx * radius, dy * radius, size * radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#efe6ff';
    ctx.globalAlpha *= 0.5 + 0.2 * Math.sin(time * 2);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.62, radius * 1.62, 0, 0, TAU);
    ctx.setLineDash([3, 11]);
    ctx.stroke();
    ctx.restore();
    MoonArt.orbit(ctx, boss, x, y, (depth) => depth >= 0);
  }

  static orbit(ctx, { radius, time, state }, x, y, visible) {
    const speed = state === 'windup' ? 3.4 : 1.5;
    for (const turn of [0, Math.PI]) {
      const angle = time * speed + turn;
      if (!visible(Math.sin(angle))) continue;
      ctx.save();
      ctx.translate(x + Math.cos(angle) * radius * 1.6, y + Math.sin(angle) * radius * 1.6);
      ctx.rotate(angle);
      ctx.fillStyle = turn ? '#ffe6a8' : '#e8deff';
      ctx.strokeStyle = '#2a1c4d';
      ctx.lineWidth = 3;
      MoonArt.crescent(ctx, radius * 0.56);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  static burst(ctx, { radius }, progress) {
    ctx.save();
    ctx.globalAlpha *= 1 - progress;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, radius * (0.7 + progress * 0.3) * (1 - progress), 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#d9c9ff';
    ctx.strokeStyle = '#2a1c4d';
    ctx.lineWidth = 2.5;
    for (let index = 0; index < 10; index++) {
      ctx.save();
      ctx.rotate((index / 10) * TAU);
      ctx.translate(radius * (0.3 + progress * 0.75), 0);
      MoonArt.crescent(ctx, radius * 0.17);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
