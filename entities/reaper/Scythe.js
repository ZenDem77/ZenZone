import { ScytheShape } from './ScytheShape.js';

const TAU = Math.PI * 2;

export class Scythe {
  static line(ctx, points) {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  }

  static trace(ctx, points) {
    Scythe.line(ctx, points);
    ctx.closePath();
  }

  static stroke(ctx, points, color, width) {
    Scythe.line(ctx, points);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  static plate(ctx, points, color, ink, width = 3.4) {
    Scythe.trace(ctx, points);
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  }

  static render(ctx, settings, { ink, wild = 0, time = 0, edge = 1, flash = null, stain = 0, drip = '#7d101c' }) {
    ctx.save();
    ctx.scale(1, edge);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (settings.second) Scythe.renderSecond(ctx, settings, { ink, flash });
    Scythe.renderPole(ctx, settings, { ink, flash });
    Scythe.renderBlade(ctx, settings, { ink, flash, soak: Math.min(1, Math.max(stain, wild)) });
    Scythe.renderBones(ctx, ScytheShape.bladeBones(settings), settings, { ink, flash });
    Scythe.renderJoint(ctx, settings, { ink, flash, time });
    if (!flash && (wild > 0 || settings.blade.drips)) Scythe.renderDrips(ctx, settings, { ink, time, color: drip, strength: Math.max(wild, 0.65) });
    ctx.restore();
  }

  static renderPole(ctx, settings, { ink, flash }) {
    const { head, butt, pole } = settings;
    const half = pole.width / 2;
    Scythe.plate(ctx, ScytheShape.spike(settings), flash ?? pole.bone, ink);
    Scythe.plate(ctx, [[butt, -half], [head, -half], [head, half], [butt, half]], flash ?? pole.color, ink, 3.6);
    Scythe.renderBones(ctx, ScytheShape.poleBones(settings), settings, { ink, flash });
    if (flash) return;
    Scythe.stroke(ctx, [[butt + 5, -half * 0.5], [pole.spine[0] - 2, -half * 0.5]], pole.light, 1.2);
    for (const [at, count] of pole.wraps) for (let index = 0; index < count; index++) {
      Scythe.stroke(ctx, [[at + index * 3 - 1.2, -half * 1.2], [at + index * 3 + 1.2, half * 1.2]], pole.wrap, 2.3);
    }
  }

  static renderBones(ctx, bones, { pole }, { ink, flash }) {
    for (const { outline, light, crack } of bones) {
      Scythe.plate(ctx, outline, flash ?? pole.bone, ink, 2.3);
      if (flash) continue;
      if (light) Scythe.stroke(ctx, light, pole.light, 1.2);
      Scythe.stroke(ctx, crack, pole.crack, 1.5);
    }
  }

  static renderSecond(ctx, settings, { ink, flash }) {
    const { blade } = settings;
    const { outline, inner } = ScytheShape.second(settings);
    Scythe.plate(ctx, outline, flash ?? blade.steel, ink);
    if (flash) return;
    ctx.save();
    Scythe.trace(ctx, outline);
    ctx.clip();
    Scythe.stroke(ctx, inner, blade.edge, 5);
    ctx.restore();
  }

  static renderBlade(ctx, settings, { ink, flash, soak }) {
    const { blade } = settings;
    const shape = ScytheShape.blade(settings);
    Scythe.plate(ctx, shape, flash ?? blade.steel, ink, 4);
    if (flash) return;
    ctx.save();
    Scythe.trace(ctx, shape);
    ctx.clip();
    if (soak > 0) Scythe.renderSoak(ctx, settings, soak);
    const front = ScytheShape.front(settings);
    Scythe.stroke(ctx, front, blade.edge, blade.thick * 0.5);
    Scythe.stroke(ctx, front, blade.glint, 2);
    const from = blade.along * 0.3;
    Scythe.stroke(ctx, Array.from({ length: 21 }, (_, index) => ScytheShape.inside(settings, from + ((0.86 - from) * index) / 20, 0.3)), blade.shine, 1.5);
    for (let index = 0; index < blade.veins; index++) {
      const t = 0.16 + (index / blade.veins) * 0.62;
      Scythe.stroke(ctx, [[t, 0.1], [t + 0.05, 0.36], [t + 0.03, 0.72]].map(([at, share]) => ScytheShape.inside(settings, at, share)), blade.edge, 1.3);
    }
    ctx.restore();
  }

  static renderSoak(ctx, settings, soak) {
    const { blade } = settings;
    const at = ScytheShape.curve(settings);
    const start = 1 - 0.96 * soak;
    const deep = blade.thick * 1.6;
    const spots = Array.from({ length: 17 }, (_, index) => at(start + ((1 - start) * index) / 16));
    const { x, y, nx, ny, tx, ty } = spots[0];
    const torn = Array.from({ length: 6 }, (_, index) => {
      const down = (1 - index / 5) * deep;
      const wave = index % 2 ? 4 : -5;
      return [x - nx * down + tx * wave, y - ny * down + ty * wave];
    });
    Scythe.trace(ctx, [...spots.map((spot) => [spot.x + spot.nx * 4, spot.y + spot.ny * 4]), ...spots.toReversed().map((spot) => [spot.x - spot.nx * deep, spot.y - spot.ny * deep]), ...torn]);
    ctx.fillStyle = blade.stain;
    ctx.fill();
  }

  static renderJoint(ctx, settings, { ink, flash, time }) {
    const { head, blade: { heel }, pole, core } = settings;
    Scythe.plate(ctx, ScytheShape.joint(settings), flash ?? pole.bone, ink);
    if (flash) return;
    Scythe.stroke(ctx, [[head - 1, -heel * 0.7], [head + 6, -3]], pole.light, 1.3);
    ctx.fillStyle = core ?? pole.crack;
    ctx.beginPath();
    ctx.ellipse(head, 1, core ? 3.6 : 2.6, core ? 2.2 + 0.5 * Math.sin(time * 3) : 2, 0.4, 0, TAU);
    ctx.fill();
    if (!core) return;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(head, 1, 0.9, 2, 0.4, 0, TAU);
    ctx.fill();
  }

  static renderDrips(ctx, settings, { ink, time, color, strength }) {
    const at = ScytheShape.curve(settings);
    ctx.save();
    const { globalAlpha } = ctx;
    ctx.fillStyle = color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    for (let index = 0; index < 4; index++) {
      const share = (time * (0.5 + index * 0.13) + index * 0.29) % 1;
      const { x, y, nx, ny } = at(0.94 - share * 0.7);
      const size = (2.8 - share * 1.5) * strength;
      const away = 4 + share * 9;
      ctx.globalAlpha = globalAlpha * Math.min(1, (1 - share) * 1.8) * strength;
      ctx.beginPath();
      ctx.ellipse(x + nx * away, y + ny * away, size, size * 1.7, 0.2, 0, TAU);
      ctx.stroke();
      ctx.fill();
    }
    ctx.restore();
  }
}
