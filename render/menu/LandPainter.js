import { CONFIG } from '../../data/config.js';
import { MENU_SCENE } from '../../data/menuScene.js';
import { SeededRandom } from '../SeededRandom.js';

const STEP = 16;

export class LandPainter {
  constructor() {
    const { ground, seed, islands } = MENU_SCENE;
    const random = new SeededRandom(seed + 1);
    this.tufts = Array.from({ length: ground.tufts }, () => ({ x: random.next() * (CONFIG.canvas.width + 80) - 40, height: random.range(6, 17), lean: random.range(-5, 5), phase: random.next() * 6 }));
    this.rocks = islands.map((island) => LandPainter.rock(new SeededRandom(seed + island.seed)));
  }

  static rock(random) {
    const under = Array.from({ length: 7 }, (_, index) => {
      const share = (index + 1) / 8;
      return [1 - share * 2, Math.sin(share * Math.PI) * random.range(0.65, 1.15) + 0.06];
    });
    return { under, trees: Array.from({ length: 3 }, (_, index) => ({ x: -0.5 + index * 0.45 + random.range(-0.1, 0.1), height: random.range(0.36, 0.7) })) };
  }

  static ridgeY({ base, rise, wave, phase }, x) {
    return base - rise * (0.5 + 0.34 * Math.sin(x / wave + phase) + 0.2 * Math.sin(x / (wave * 0.37) + phase * 2.3) + 0.07 * Math.sin(x / (wave * 0.11) + phase * 5));
  }

  static groundY(x) {
    const { base, crest, center, spread } = MENU_SCENE.ground;
    return base - crest * Math.exp(-(((x - center) / spread) ** 2)) + Math.sin(x / 90) * 5;
  }

  renderIslands(ctx, theme, time, shift) {
    MENU_SCENE.islands.forEach((island, index) => {
      const { x, y, size, depth, bob, rate } = island;
      const { under, trees } = this.rocks[index];
      ctx.save();
      ctx.translate(x + shift.x * depth, y + shift.y * depth + Math.sin(time * rate + index * 2) * bob);
      ctx.fillStyle = theme.ridges[2];
      ctx.strokeStyle = theme.rim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.quadraticCurveTo(0, -size * 0.2, size, 0);
      under.forEach(([px, py]) => ctx.lineTo(px * size, py * size));
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.quadraticCurveTo(0, -size * 0.2, size, 0);
      ctx.stroke();
      ctx.fillStyle = theme.ridges[1];
      for (const tree of trees) {
        const top = -size * (0.08 + tree.height);
        ctx.beginPath();
        ctx.moveTo(tree.x * size, top);
        ctx.lineTo(tree.x * size + size * 0.14, -size * 0.06);
        ctx.lineTo(tree.x * size - size * 0.14, -size * 0.06);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  renderRidges(ctx, theme, shift) {
    const { width, height } = CONFIG.canvas;
    MENU_SCENE.ridges.forEach((ridge, index) => {
      ctx.save();
      ctx.translate(shift.x * ridge.depth, shift.y * ridge.depth * 0.5);
      ctx.fillStyle = theme.ridges[index];
      ctx.beginPath();
      ctx.moveTo(-40, height + 20);
      for (let x = -40; x <= width + 40; x += STEP) ctx.lineTo(x, LandPainter.ridgeY(ridge, x));
      ctx.lineTo(width + 40, height + 20);
      ctx.fill();
      ctx.restore();
      if (index === 0) this.renderCastle(ctx, theme, shift);
    });
  }

  renderCastle(ctx, theme, shift) {
    const { x, y, scale, depth, light } = MENU_SCENE.castle;
    ctx.save();
    ctx.translate(x + shift.x * depth, y + shift.y * depth * 0.5);
    ctx.scale(scale, scale);
    ctx.fillStyle = theme.ridges[1];
    for (const [left, wide, tall, roof] of [[-74, 22, 66, 26], [-52, 104, 38, 0], [-30, 20, 92, 34], [2, 26, 122, 44], [52, 20, 76, 28]]) {
      ctx.fillRect(left, -tall, wide, tall + 60);
      if (!roof) continue;
      ctx.beginPath();
      ctx.moveTo(left - 4, -tall);
      ctx.lineTo(left + wide / 2, -tall - roof);
      ctx.lineTo(left + wide + 4, -tall);
      ctx.fill();
    }
    ctx.fillStyle = light;
    for (const [wx, wy] of [[-65, -46], [-22, -70], [-22, -48], [13, -98], [13, -72], [60, -56], [-40, -22], [36, -22]]) ctx.fillRect(wx, wy, 4, 7);
    ctx.restore();
  }

  renderGround(ctx, theme, time, shift) {
    const { width, height } = CONFIG.canvas;
    const { depth } = MENU_SCENE.ground;
    ctx.save();
    ctx.translate(shift.x * depth, shift.y * depth * 0.4);
    ctx.fillStyle = theme.ground;
    ctx.strokeStyle = theme.rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = -40; x <= width + 40; x += STEP) ctx.lineTo(x, LandPainter.groundY(x));
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.stroke();
    ctx.restore();
    ctx.lineTo(width + 40, height + 30);
    ctx.lineTo(-40, height + 30);
    ctx.fill();
    ctx.strokeStyle = theme.ground;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const { x, height: tall, lean, phase } of this.tufts) {
      const y = LandPainter.groundY(x) + 3;
      const sway = Math.sin(time * 1.4 + phase + x / 160) * 2.5;
      for (const spread of [-4, 0, 4]) {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x, y - tall * 0.45, x + spread * 1.4 + lean + sway, y - tall + Math.abs(spread) * 0.6);
      }
    }
    ctx.stroke();
    ctx.restore();
  }
}
