import { CONFIG } from '../../data/config.js';
import { GlowDisc } from '../../effects/GlowDisc.js';

const TAU = Math.PI * 2;

export class SunArt {
  static under(ctx, boss, { x, y }) {
    const { radius, time, kit, state } = boss;
    const { count, inner, outer, spin, fastSpin, color, edge } = kit.blades;
    const turn = time * spin + (state === 'windup' ? boss.expression.intensity() * fastSpin : 0);
    GlowDisc.render(ctx, x, y, radius * 2.2, kit.colors.glow, 0.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    for (let index = 0; index < count; index++) {
      ctx.save();
      ctx.rotate(turn + (index / count) * TAU);
      const long = radius * (index % 2 ? outer * 0.88 : outer);
      ctx.beginPath();
      ctx.moveTo(radius * inner * 0.9, -radius * 0.24);
      ctx.quadraticCurveTo(long * 0.92, -radius * 0.2, long, radius * 0.16);
      ctx.quadraticCurveTo(long * 0.8, radius * 0.06, radius * inner * 0.9, radius * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  static over(ctx, { radius, time, kit }, { x, y }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = kit.colors.glow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.84, 0, TAU);
    ctx.stroke();
    ctx.rotate(-time * 0.4);
    ctx.fillStyle = kit.colors.glow;
    for (let index = 0; index < 12; index++) {
      ctx.rotate(TAU / 12);
      ctx.beginPath();
      [[radius * 0.8, -4], [radius * 0.7, 0], [radius * 0.8, 4]].forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  static beams(ctx, boss) {
    const { width } = boss.kit.hands;
    const live = boss.beamsLive;
    const flicker = 1 + 0.08 * Math.sin(boss.time * 38);
    const layers = live
      ? [['#7a2c10', width + 8, 0.55], ['#ff9d3c', width * flicker, 0.9], ['#ffe08a', width * 0.6 * flicker, 1], ['#ffffff', width * 0.24, 1]]
      : [['#ffffff', width, 0.18 + 0.12 * Math.sin(boss.time * 14)], ['#ffffff', 3, 0.9]];
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(boss.beamAngle);
    boss.beamLengths.forEach((length, index) => {
      ctx.save();
      ctx.rotate(index * Math.PI);
      layers.forEach(([color, size, opacity]) => {
        ctx.globalAlpha = opacity;
        ctx.fillStyle = color;
        ctx.fillRect(boss.radius * 0.8, -size / 2, Math.max(0, length - boss.radius * 0.8), size);
      });
      ctx.restore();
      if (live) GlowDisc.render(ctx, Math.cos(index * Math.PI) * length, 0, width * 1.6, '#ffd76b', 0.9);
    });
    ctx.restore();
  }

  static mound(ctx, boss, sunk) {
    const { mound, dust, crumbs } = boss.kit.dive;
    const { x, y, radius, time, state } = boss;
    const rush = state === 'windup' ? 1 + boss.expression.intensity() : 1;
    const { gold } = CONFIG.theme.telegraph;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= sunk;
    ctx.fillStyle = mound;
    ctx.strokeStyle = '#3b2716';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(Math.sin(time * 40) * rush, 8, radius * 1.1, radius * 0.6, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = dust;
    for (let index = 0; index < crumbs; index++) {
      const angle = (index / crumbs) * TAU;
      const hop = Math.abs(Math.sin(time * 9 + index * 1.7)) * 12 * rush;
      const size = 3 + (index % 3);
      ctx.fillRect(Math.cos(angle) * radius - size / 2, 8 + Math.sin(angle) * radius * 0.52 - hop, size, size);
    }
    if (state === 'windup') {
      const reach = boss.moves.erupt.radius;
      const progress = boss.expression.intensity();
      ctx.strokeStyle = gold;
      ctx.fillStyle = gold;
      ctx.globalAlpha = 0.14 + progress * 0.14;
      ctx.beginPath();
      ctx.arc(0, 0, reach * progress, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, reach, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}
