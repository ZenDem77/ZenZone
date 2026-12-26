import { PictureShelf } from '../../render/PictureShelf.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { GIANT } from '../../data/worldEnd/giant.js';
import { ZenFace } from './ZenFace.js';
import { GiantHand } from './GiantHand.js';
import { Space } from './Space.js';

export class StarGiant {
  constructor() {
    this.shelf = new PictureShelf();
  }

  get stars() {
    return this.shelf.take('stars', () => StarGiant.starfield());
  }

  static starfield() {
    const canvas = document.createElement('canvas');
    canvas.width = 700;
    canvas.height = 700;
    const ctx = canvas.getContext('2d');
    const random = new SeededRandom(GIANT.seed);
    for (let index = 0; index < 26; index++) {
      const x = random.range(0, 700);
      const y = random.range(0, 700);
      const reach = random.range(60, 190);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, reach);
      glow.addColorStop(0, random.pick(['#5b34c055', '#3a22a04a', '#7d3fd03c']));
      glow.addColorStop(1, '#5b34c000');
      ctx.fillStyle = glow;
      ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    const points = Array.from({ length: 34 }, () => ({ x: random.range(20, 680), y: random.range(20, 680), size: random.range(3, 7) }));
    ctx.strokeStyle = '#a98bff55';
    ctx.lineWidth = 1.4;
    points.forEach((point) => {
      const near = points.filter((other) => other !== point).sort((a, b) => Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y))[0];
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(near.x, near.y);
      ctx.stroke();
    });
    ctx.fillStyle = '#efe6ff';
    points.forEach(({ x, y, size }) => Space.sparkle(ctx, x, y, size * 1.7));
    for (let index = 0; index < 520; index++) {
      ctx.globalAlpha = random.range(0.25, 0.95);
      const size = 0.7 + 2 * random.next() ** 4;
      ctx.fillRect(random.range(0, 700), random.range(0, 700), size, size);
    }
    ctx.globalAlpha = 1;
    return canvas;
  }

  renderBody(ctx, { look = 0, open = 1, light = 1 } = {}) {
    const { head, shoulders, chest, colors } = GIANT;
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.lineJoin = 'round';
    const body = new Path2D();
    shoulders.forEach(([x, y], index) => body[index ? 'lineTo' : 'moveTo'](x, y));
    body.closePath();
    const shade = ctx.createLinearGradient(0, 80, 0, 620);
    shade.addColorStop(0, '#160a38');
    shade.addColorStop(0.5, '#0b0422');
    shade.addColorStop(1, '#05020f');
    this.shape(ctx, body, shade, light, () => ctx.drawImage(this.stars, -720, 80, 1440, 720));
    ctx.save();
    ctx.clip(body);
    ctx.strokeStyle = colors.edge;
    ctx.globalAlpha = 0.5 * light;
    ctx.lineWidth = 4;
    chest.forEach((line) => {
      ctx.beginPath();
      line.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.stroke();
    });
    ctx.restore();
    const skull = new Path2D();
    ZenFace.octagon(skull, 0, 0, head.radius, Math.PI / 2 + 0.03 * Math.sin(look));
    const face = ctx.createLinearGradient(0, -head.radius, 0, head.radius);
    face.addColorStop(0, '#2c1a63');
    face.addColorStop(0.55, '#170a3a');
    face.addColorStop(1, '#0a041f');
    this.shape(ctx, skull, face, light, () => {
      ctx.globalAlpha = 0.7;
      ctx.drawImage(this.stars, -head.radius, -head.radius, head.radius * 2, head.radius * 2);
    });
    this.renderFace(ctx, head.radius, open, look);
    ctx.restore();
  }

  renderFace(ctx, radius, open, look) {
    const { eye, eyeGlow } = GIANT.colors;
    ctx.save();
    ctx.translate(0, look * radius * 0.05);
    ctx.shadowColor = eyeGlow;
    ctx.shadowBlur = 40;
    ctx.fillStyle = eyeGlow;
    ZenFace.eyes(ctx, 0, 0, radius, open);
    ctx.shadowBlur = 14;
    ctx.fillStyle = eye;
    ZenFace.eyes(ctx, 0, 0, radius, open);
    ctx.globalAlpha = 0.85;
    ZenFace.mouth(ctx, 0, 0, radius);
    ctx.restore();
  }

  shape(ctx, path, fill, light, paint) {
    const { rim, glow } = GIANT.colors;
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 34;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.4 + 0.6 * light;
    ctx.stroke(path);
    ctx.restore();
    ctx.fillStyle = fill;
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    paint();
    ctx.restore();
  }

  renderHand(ctx, options) {
    GiantHand.render(ctx, { ...options, stars: this.stars });
  }
}
