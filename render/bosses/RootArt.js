import { GlowDisc } from '../../effects/GlowDisc.js';

const TAU = Math.PI * 2;
const LEAVES = 16;
const LEAF_COLORS = ['#d9763a', '#e89a45', '#b8512f', '#f0b95a'];

export class RootArt {
  static leaf(ctx, length, width) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.4, -width, length, 0);
    ctx.quadraticCurveTo(length * 0.4, width, 0, 0);
    ctx.closePath();
  }

  static under(ctx, boss, { x, y }) {
    const { radius, time } = boss;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#3b2320';
    ctx.lineWidth = 2.5;
    for (let index = 0; index < LEAVES; index++) {
      const angle = (index / LEAVES) * TAU + Math.sin(time * 1.3 + index) * 0.06;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(radius * 0.86, 0);
      ctx.rotate(Math.sin(time * 1.7 + index * 2) * 0.18 + (index % 2 ? 0.35 : -0.25));
      ctx.fillStyle = LEAF_COLORS[index % LEAF_COLORS.length];
      RootArt.leaf(ctx, radius * (index % 2 ? 0.52 : 0.64), radius * 0.2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  static over(ctx, boss, { x, y }) {
    const { radius, time, angle, kit } = boss;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = '#2f1b18';
    ctx.lineWidth = 2;
    ctx.globalAlpha *= 0.45;
    for (const [share, from, to] of [[0.84, 0.5, 2.4], [0.72, -2.5, -0.9], [0.88, 3.6, 5.2]]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * share, from, to);
      ctx.stroke();
    }
    ctx.restore();
    const beat = 0.5 + 0.5 * Math.sin(time * 3.4);
    const coreX = x - Math.cos(angle) * radius * 0.74;
    const coreY = y - Math.sin(angle) * radius * 0.74;
    GlowDisc.render(ctx, coreX, coreY, radius * (0.62 + beat * 0.12), kit.colors.glow, 0.85);
    ctx.save();
    ctx.fillStyle = '#fff3cf';
    ctx.strokeStyle = '#c9641f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(coreX, coreY, radius * (0.17 + beat * 0.02), 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (boss.barkUp) RootArt.bark(ctx, boss, x, y);
  }

  static bark(ctx, boss, x, y) {
    const { radius, angle, time } = boss;
    const { arcDegrees, health, offset, width, face, edge } = boss.kit.bark;
    const plates = 5;
    const half = (arcDegrees * Math.PI) / 360;
    const recent = Math.max(0, 1 - (time - boss.barkHitAt) / 0.14);
    const left = boss.bark / health;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    for (let plate = 0; plate < plates; plate++) {
      const from = -half + (plate / plates) * half * 2 + 0.05;
      const to = -half + ((plate + 1) / plates) * half * 2 - 0.05;
      const reach = radius + offset + (plate % 2) * 5 + recent * 5;
      for (const [color, size] of [[edge, width + 6], [recent > 0 ? '#ffffff' : face, width * (0.45 + left * 0.55)]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.arc(0, 0, reach, from, to);
        ctx.stroke();
      }
      if (left > 1 - plate / plates) continue;
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.5;
      const middle = (from + to) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(middle - 0.06) * (reach - width * 0.6), Math.sin(middle - 0.06) * (reach - width * 0.6));
      ctx.lineTo(Math.cos(middle + 0.05) * reach, Math.sin(middle + 0.05) * reach);
      ctx.lineTo(Math.cos(middle - 0.03) * (reach + width * 0.6), Math.sin(middle - 0.03) * (reach + width * 0.6));
      ctx.stroke();
    }
    ctx.restore();
  }

  static lane(ctx, { length, width, angle }, progress) {
    const spacing = 52;
    const rise = Math.min(1, progress * 5) * (1 - Math.max(0, progress - 0.55) / 0.45);
    const spots = Array.from({ length: Math.ceil(length / spacing) }, (_, index) => {
      const along = index * spacing;
      const across = ((index % 3) - 1) * width * 0.24;
      return { index, x: along * Math.cos(angle) - across * Math.sin(angle), y: along * Math.sin(angle) + across * Math.cos(angle) };
    }).sort((a, b) => a.y - b.y);
    ctx.rotate(-angle);
    spots.forEach(({ index, x, y }) => RootArt.thorn(ctx, x, y, (56 + (index % 4) * 11) * rise, index % 2 ? 1 : -1));
  }

  static thorn(ctx, x, y, height, side) {
    ctx.fillStyle = '#2b1712';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 28, 10, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7d5236';
    ctx.strokeStyle = '#2f1b18';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 17, y + 4);
    ctx.quadraticCurveTo(x - 10 * side, y - height * 0.55, x + 15 * side, y - height);
    ctx.quadraticCurveTo(x + 9, y - height * 0.4, x + 17, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#a8744d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.quadraticCurveTo(x - 4 * side, y - height * 0.5, x + 9 * side, y - height * 0.82);
    ctx.stroke();
  }
}
