import { SETTLEMENT_STYLES } from '../data/settlements.js';
import { MoonstonePainter } from './MoonstonePainter.js';
import { TownPainter } from './TownPainter.js';

const TAU = Math.PI * 2;

export class PropPainter {
  static paint(ctx, prop, look) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.5;
    if (prop.style) {
      const style = SETTLEMENT_STYLES[prop.style];
      ctx.strokeStyle = style.outline;
      TownPainter[prop.kind](ctx, style, prop.variant);
    } else if (prop.kind === 'moonstone') MoonstonePainter.paint(ctx, prop.variant);
    else if (prop.kind === 'tree') PropPainter[prop.species](ctx, look.trees[prop.species], look, prop.variant);
    else PropPainter[prop.kind](ctx, look.palette, prop.variant ?? 0);
  }

  static key({ kind, species = '', style = '', variant = 0 }) {
    return `${kind}${species}${style}${variant}`;
  }

  static polygon(ctx, color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  static trunk(ctx, color, outline, top, width = 7) {
    ctx.strokeStyle = outline;
    PropPainter.polygon(ctx, color, [[-width, 0], [-width * 0.55, top], [width * 0.55, top], [width, 0]]);
  }

  static crown(ctx, colors, outline, blobs) {
    ctx.strokeStyle = outline;
    ctx.beginPath();
    blobs.forEach(([x, y, r]) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); });
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = colors[1];
    ctx.fill();
    ctx.fillStyle = colors[0];
    ctx.beginPath();
    blobs.forEach(([x, y, r]) => { ctx.moveTo(x - 3 + r * 0.86, y - 5); ctx.arc(x - 3, y - 5, r * 0.86, 0, TAU); });
    ctx.fill();
    ctx.fillStyle = colors[2];
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    blobs.forEach(([x, y, r]) => { ctx.moveTo(x - 8 + r * 0.45, y - 12); ctx.arc(x - 8, y - 12, r * 0.45, 0, TAU); });
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  static maple(ctx, colors, look, variant) {
    PropPainter.trunk(ctx, look.palette.trunk, look.trees.outline, -52);
    const shift = [0, 6, -5][variant];
    PropPainter.crown(ctx, colors, look.trees.outline, [[-26, -62, 27], [26 + shift, -60, 25], [shift, -90, 31], [0, -54, 25]]);
  }

  static birch(ctx, colors, look, variant) {
    PropPainter.trunk(ctx, '#d6cbb8', look.trees.outline, -70, 5);
    PropPainter.crown(ctx, colors, look.trees.outline, [[0, -66, 22], [-9 + variant * 5, -92, 21], [3, -114 + variant * 5, 15]]);
  }

  static pine(ctx, colors, look, variant) {
    PropPainter.trunk(ctx, look.palette.trunk, look.trees.outline, -30);
    const height = 1 + variant * 0.09;
    ctx.strokeStyle = look.trees.outline;
    [[-24, 38, 34], [-54, 31, 34], [-84, 22, 36]].forEach(([y, half, rise], index) => {
      PropPainter.polygon(ctx, colors[index % 2], [[-half, y * height], [0, (y - rise) * height], [half, y * height], [half * 0.4, (y + 7) * height], [-half * 0.4, (y + 7) * height]]);
    });
    ctx.fillStyle = colors[2];
    ctx.beginPath();
    ctx.ellipse(-8, -94 * height, 4, 14, 0.35, 0, TAU);
    ctx.fill();
  }

  static moonwood(ctx, colors, look, variant) {
    PropPainter.trunk(ctx, '#565069', look.trees.outline, -60, 6);
    PropPainter.crown(ctx, colors, look.trees.outline, [[-20, -66, 21], [22, -72, 21], [variant * 3, -96, 25]]);
    ctx.fillStyle = '#e4e8ff';
    [[-24, -72], [14, -92], [26, -64], [-6, -108]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill(); });
  }

  static crystal(ctx, colors, look, variant) {
    ctx.strokeStyle = look.trees.outline;
    const lean = [0, 7, -7][variant];
    PropPainter.polygon(ctx, colors[1], [[-24, 0], [-32, -34], [-22, -50], [-10, -30], [-8, 0]]);
    PropPainter.polygon(ctx, colors[1], [[8, 0], [12, -30], [25, -44], [31, -28], [24, 0]]);
    PropPainter.polygon(ctx, colors[0], [[-13, 2], [-17 + lean, -56], [lean, -86], [16 + lean, -52], [13, 2]]);
    PropPainter.polygon(ctx, colors[2], [[-13, 2], [-17 + lean, -56], [lean, -86], [-2 + lean, -48], [-1, 2]]);
  }

  static snowpine(ctx, colors, look, variant) {
    PropPainter.pine(ctx, colors, look, variant);
    const height = 1 + variant * 0.09;
    ctx.fillStyle = colors[2];
    [[-24, 38, 34], [-54, 31, 34], [-84, 22, 36]].forEach(([y, half, rise]) => {
      const top = (y - rise) * height;
      const low = y * height;
      ctx.beginPath();
      ctx.moveTo(0, top + 2);
      ctx.lineTo(half * 0.72, low - 9);
      ctx.quadraticCurveTo(half * 0.42, low - 15, half * 0.3, low - 7);
      ctx.quadraticCurveTo(half * 0.05, low - 17, -half * 0.18, low - 7);
      ctx.quadraticCurveTo(-half * 0.45, low - 16, -half * 0.72, low - 9);
      ctx.closePath();
      ctx.fill();
    });
    ctx.beginPath();
    ctx.ellipse(0, 1, 17, 5, 0, 0, TAU);
    ctx.fill();
  }

  static cactus(ctx, colors, look, variant) {
    const height = [84, 98, 70][variant];
    const limbs = (color, width, shift) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(shift, -4);
      ctx.lineTo(shift, -height);
      ctx.moveTo(shift, -height * 0.38);
      ctx.quadraticCurveTo(-26 + shift, -height * 0.36, -26 + shift, -height * 0.66);
      if (variant !== 2) {
        ctx.moveTo(shift, -height * 0.52);
        ctx.quadraticCurveTo(25 + shift, -height * 0.5, 25 + shift, -height * 0.82);
      }
      ctx.stroke();
    };
    limbs(look.trees.outline, 23, 0);
    limbs(colors[1], 18, 0);
    limbs(colors[0], 12, -2);
    limbs(colors[2], 2.5, -4);
    ctx.fillStyle = look.flowers.colors[1];
    ctx.beginPath();
    ctx.arc(0, -height - 9, 5, 0, TAU);
    ctx.fill();
  }

  static palm(ctx, colors, look, variant) {
    const lean = [10, -12, 4][variant];
    ctx.strokeStyle = look.trees.outline;
    PropPainter.polygon(ctx, look.palette.trunk, [[-8, 0], [-5 + lean * 0.5, -46], [-4 + lean, -92], [4 + lean, -92], [6 + lean * 0.5, -46], [8, 0]]);
    [[-1, -0.1], [1, -0.1], [-0.85, 0.42], [0.85, 0.42], [-0.6, -0.55], [0.6, -0.55]].forEach(([side, drop], index) => {
      const tip = [lean + side * 50, -92 + drop * 44];
      ctx.fillStyle = colors[index % 3];
      ctx.beginPath();
      ctx.moveTo(lean, -95);
      ctx.quadraticCurveTo(lean + side * 26, -122 + drop * 26, ...tip);
      ctx.quadraticCurveTo(lean + side * 22, -98 + drop * 30, lean, -88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  static deadwood(ctx, colors, look, variant) {
    const lean = [6, -8, 0][variant];
    const branches = (color, extra) => {
      ctx.strokeStyle = color;
      for (const [width, points] of [[11, [[0, -2], [lean * 0.4, -34], [lean, -62]]], [6, [[lean * 0.5, -40], [-22, -64], [-28, -92]]], [6, [[lean, -58], [20 + lean, -78], [24 + lean, -108]]], [4, [[-22, -64], [-42, -72]]], [4, [[18 + lean, -76], [42, -84]]]]) {
        ctx.lineWidth = width + extra;
        ctx.beginPath();
        points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
      }
    };
    branches(look.trees.outline, 5);
    branches(colors[0], 0);
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.lineTo(lean - 2, -58);
    ctx.stroke();
  }

  static hut(ctx, palette) {
    ctx.strokeStyle = '#43353a';
    PropPainter.polygon(ctx, '#8a7360', [[-46, 0], [-46, -36], [46, -36], [46, 0]]);
    PropPainter.polygon(ctx, '#2f2633', [[-14, 0], [-14, -22], [0, -31], [14, -22], [14, 0]]);
    PropPainter.polygon(ctx, '#a68f6e', [[-64, -28], [-26, -88], [0, -98], [26, -88], [64, -28], [0, -40]]);
    ctx.globalAlpha = 0.45;
    [-40, -20, 0, 20, 40].forEach((x) => { ctx.beginPath(); ctx.moveTo(x * 0.35, -88); ctx.lineTo(x, -37); ctx.stroke(); });
    ctx.globalAlpha = 1;
    if (palette.roofSnow) PropPainter.polygon(ctx, palette.roofSnow, [[-50, -48], [-26, -88], [0, -98], [26, -88], [50, -48], [38, -56], [26, -46], [12, -60], [-2, -50], [-16, -61], [-30, -48], [-40, -57]]);
    PropPainter.polygon(ctx, '#6a589e', [[-12, -93], [0, -118], [12, -93], [0, -98]]);
    if (palette.roofSnow) return;
    ctx.fillStyle = palette.moss;
    ctx.beginPath();
    ctx.ellipse(-34, -50, 14, 6, -0.9, 0, TAU);
    ctx.fill();
  }

  static tower(ctx) {
    ctx.strokeStyle = '#43353a';
    [[-26, -20], [18, 24]].forEach(([left, right]) => PropPainter.polygon(ctx, '#7b6251', [[left - 4, 0], [left + 4, -92], [right, -92], [right, 0]]));
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, -10);
    ctx.lineTo(20, -52);
    ctx.moveTo(20, -10);
    ctx.lineTo(-22, -52);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    PropPainter.polygon(ctx, '#92785f', [[-38, -88], [-38, -104], [38, -104], [38, -88]]);
    PropPainter.polygon(ctx, '#92785f', [[-34, -104], [-34, -124], [-28, -124], [-28, -112], [28, -112], [28, -124], [34, -124], [34, -104]]);
    PropPainter.polygon(ctx, '#a68f6e', [[-46, -140], [0, -172], [46, -140]]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-32, -122);
    ctx.lineTo(-32, -142);
    ctx.moveTo(32, -122);
    ctx.lineTo(32, -142);
    ctx.stroke();
  }

  static pillar(ctx, palette, variant) {
    const height = [86, 54, 30][variant];
    ctx.strokeStyle = palette.stoneDeep;
    PropPainter.polygon(ctx, palette.stoneSide, [[-20, 0], [-20, -10], [20, -10], [20, 0]]);
    PropPainter.polygon(ctx, palette.stoneSide, [[-14, -10], [-13, -height], [-4, -height - 7], [5, -height + 3], [13, -height - 4], [14, -10]]);
    PropPainter.polygon(ctx, palette.stoneTop, [[-14, -10], [-13, -height], [-4, -height - 7], [-3, -10]]);
    ctx.fillStyle = palette.moss;
    ctx.beginPath();
    ctx.ellipse(8, -14, 9, 5, 0.2, 0, TAU);
    ctx.fill();
  }

  static waypoint(ctx, palette) {
    ctx.strokeStyle = palette.stoneDeep;
    PropPainter.polygon(ctx, palette.stoneSide, [[-28, 0], [-24, -13], [24, -13], [28, 0]]);
    PropPainter.polygon(ctx, palette.stoneTop, [[-16, -13], [-12, -46], [12, -46], [16, -13]]);
    PropPainter.polygon(ctx, palette.stoneSide, [[-22, -46], [-17, -56], [17, -56], [22, -46]]);
  }
}
