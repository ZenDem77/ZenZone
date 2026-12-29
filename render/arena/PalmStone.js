import { STONE_PALM } from '../../data/pash/palm.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;

export class PalmStone {
  static paint(ctx, { dressed = true } = {}) {
    const random = new SeededRandom(STONE_PALM.seed + 40);
    const { colors, thick } = STONE_PALM;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(0, thick);
    PalmStone.trace(ctx);
    ctx.fillStyle = colors.side;
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    PalmStone.trace(ctx);
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 10;
    ctx.stroke();
    const face = ctx.createRadialGradient(-60, -120, 200, 0, 0, 900);
    face.addColorStop(0, colors.dark);
    face.addColorStop(0.62, colors.stone);
    face.addColorStop(1, colors.light);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.save();
    ctx.clip();
    PalmStone.patches(ctx, random);
    PalmStone.mounds(ctx);
    PalmStone.creases(ctx);
    PalmStone.cracks(ctx, random);
    STONE_PALM.marks.forEach((mark) => PalmStone.fistMark(ctx, random, ...mark));
    PalmStone.groove(ctx, random);
    PalmStone.moss(ctx, random);
    PalmStone.trace(ctx);
    ctx.strokeStyle = colors.shine;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.restore();
    if (!dressed) return;
    PalmStone.pine(ctx, STONE_PALM.pine);
    PalmStone.lantern(ctx, STONE_PALM.lantern);
  }

  static trace(ctx) {
    const { outline } = STONE_PALM;
    const middle = ([x, y], [x2, y2]) => [(x + x2) / 2, (y + y2) / 2];
    ctx.beginPath();
    ctx.moveTo(...middle(outline.at(-1), outline[0]));
    outline.forEach((point, index) => ctx.quadraticCurveTo(...point, ...middle(point, outline[(index + 1) % outline.length])));
    ctx.closePath();
  }

  static patches(ctx, random) {
    const { colors, patches, specks, half } = STONE_PALM;
    for (let index = 0; index < patches; index++) {
      ctx.globalAlpha = random.range(0.05, 0.13);
      ctx.fillStyle = index % 2 ? colors.light : colors.side;
      ctx.beginPath();
      ctx.ellipse(random.range(-half, half) * 0.75, random.range(-half, half) * 0.75, random.range(50, 170), random.range(24, 80), random.range(0, TAU), 0, TAU);
      ctx.fill();
    }
    for (let index = 0; index < specks; index++) {
      ctx.globalAlpha = random.range(0.15, 0.4);
      ctx.fillStyle = index % 3 ? colors.side : colors.light;
      const size = random.range(2, 6);
      ctx.fillRect(random.range(-half, half) * 0.75, random.range(-half, half) * 0.75, size, size * 0.7);
    }
    ctx.globalAlpha = 1;
  }

  static mounds(ctx) {
    const { colors, mounds } = STONE_PALM;
    mounds.forEach(([x, y, wide, tall, turn]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.scale(1, tall / wide);
      GlowDisc.render(ctx, 0, 0, wide, colors.light, 0.36);
      ctx.restore();
    });
  }

  static creases(ctx) {
    const { colors, creases, crease } = STONE_PALM;
    creases.forEach(([from, one, two, to]) => {
      [[colors.side, crease.width, 0, 0.85], [colors.light, crease.light, crease.width * 0.62, 0.7]].forEach(([color, width, drop, opacity]) => {
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(from[0], from[1] + drop);
        ctx.bezierCurveTo(one[0], one[1] + drop, two[0], two[1] + drop, to[0], to[1] + drop);
        ctx.stroke();
      });
    });
    ctx.globalAlpha = 1;
  }

  static crack(ctx, random, x, y, angle, steps, step, width) {
    const { colors, cracks } = STONE_PALM;
    const points = [[x, y]];
    let way = angle;
    for (let index = 0; index < steps; index++) {
      way += random.range(-cracks.turn, cracks.turn);
      const [px, py] = points.at(-1);
      points.push([px + Math.cos(way) * step, py + Math.sin(way) * step]);
    }
    ctx.strokeStyle = colors.side;
    points.slice(1).forEach((point, index) => {
      ctx.lineWidth = Math.max(1.5, width * (1 - index / steps));
      ctx.beginPath();
      ctx.moveTo(...points[index]);
      ctx.lineTo(...point);
      ctx.stroke();
    });
  }

  static cracks(ctx, random) {
    const { count, steps, step } = STONE_PALM.cracks;
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * TAU + random.range(-0.2, 0.2);
      const reach = random.range(560, 760);
      PalmStone.crack(ctx, random, Math.cos(angle) * reach, Math.sin(angle) * reach, angle + Math.PI + random.range(-0.5, 0.5), random.int(...steps), random.range(...step), 7);
    }
  }

  static fistMark(ctx, random, x, y, size, turn) {
    const { colors, mark } = STONE_PALM;
    const count = random.int(...mark.cracks);
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * TAU + random.range(-0.25, 0.25);
      PalmStone.crack(ctx, random, x + Math.cos(angle) * size * 0.75, y + Math.sin(angle) * size * 0.75, angle, 4, (size * random.range(...mark.reach)) / 4, size * 0.08);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    const hollow = (grow, drop, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(-size * 0.78 * grow, -size * 0.62 * grow + drop, size * 1.56 * grow, size * 1.24 * grow, size * 0.42);
      ctx.fill();
    };
    hollow(1.12, 3, colors.light);
    hollow(1.04, 0, colors.side);
    hollow(0.94, size * 0.07, colors.dark);
    ctx.fillStyle = colors.side;
    for (let knuckle = 0; knuckle < 4; knuckle++) {
      ctx.beginPath();
      ctx.ellipse((knuckle - 1.5) * size * 0.36, -size * 0.26, size * 0.155, size * 0.24, 0, 0, TAU);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(size * 0.1, size * 0.3, size * 0.5, size * 0.12, 0.12, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  static groove(ctx, random) {
    const { colors, groove: { reach, width, gaps, parts } } = STONE_PALM;
    for (let index = 0; index < parts; index++) {
      if (random.next() < gaps) continue;
      const from = (index / parts) * TAU;
      const to = from + (TAU / parts) * random.range(0.7, 0.94);
      [[colors.side, reach, width, 0.8], [colors.light, reach + width * 0.8, 3, 0.7]].forEach(([color, radius, line, opacity]) => {
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = line;
        ctx.beginPath();
        ctx.arc(0, 0, radius, from, to);
        ctx.stroke();
      });
    }
    ctx.globalAlpha = 1;
  }

  static moss(ctx, random) {
    const { colors, moss } = STONE_PALM;
    for (let index = 0; index < moss; index++) {
      const angle = random.range(0, TAU);
      const reach = random.range(676, 790);
      const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
      const size = random.range(9, 26);
      [[colors.mossDark, 3], [colors.moss, 0]].forEach(([color, drop]) => {
        ctx.fillStyle = color;
        for (let lump = 0; lump < 4; lump++) {
          ctx.beginPath();
          ctx.ellipse(x + (lump - 1.5) * size * 0.8, y + drop + ((lump * 7 + index) % 3) * 3, size * 0.7, size * 0.45, 0, 0, TAU);
          ctx.fill();
        }
      });
    }
  }

  static pine(ctx, { x, y, size }) {
    const { colors } = STONE_PALM;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = 'rgba(20, 18, 34, 0.3)';
    ctx.beginPath();
    ctx.ellipse(6, 8, 58, 18, 0, 0, TAU);
    ctx.fill();
    [[colors.ink, 20], [colors.wood, 12]].forEach(([color, width]) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(8, 6);
      ctx.bezierCurveTo(-26, -30, 34, -52, -14, -102);
      ctx.moveTo(2, -52);
      ctx.quadraticCurveTo(-30, -54, -52, -66);
      ctx.moveTo(8, -40);
      ctx.quadraticCurveTo(34, -44, 48, -54);
      ctx.stroke();
    });
    [[-54, -72, 40, 17], [50, -62, 34, 15], [-12, -112, 50, 22]].forEach(([px, py, wide, tall]) => {
      [[colors.ink, 5, 0], [colors.mossDark, 0, 3], [colors.moss, -5, -5]].forEach(([color, grow, drop]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        [-0.55, 0, 0.55].forEach((share) => {
          ctx.moveTo(px + share * wide + wide * 0.62, py + drop);
          ctx.ellipse(px + share * wide, py + drop - (share === 0 ? tall * 0.35 : 0), wide * 0.6 + grow, tall + grow, 0, 0, TAU);
        });
        ctx.fill();
      });
    });
    ctx.restore();
  }

  static lantern(ctx, { x, y }) {
    const { colors } = STONE_PALM;
    const part = (points, color) => {
      ctx.beginPath();
      points.forEach(([across, down]) => ctx.lineTo(x + across, y + down));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fill();
    };
    part([[-22, 8], [22, 8], [16, -4], [-16, -4]], colors.stone);
    part([[-8, -4], [8, -4], [8, -30], [-8, -30]], colors.dark);
    part([[-20, -30], [20, -30], [18, -58], [-18, -58]], colors.stone);
    part([[-10, -34], [10, -34], [10, -54], [-10, -54]], colors.lantern);
    part([[-32, -58], [32, -58], [12, -78], [-12, -78]], colors.light);
  }
}
