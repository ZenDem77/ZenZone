import { CONFIG } from '../../data/config.js';
import { MEMORY_LANDS, MEMORY_RULES } from '../../data/memories.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

const TAU = Math.PI * 2;

export class MemoryGround {
  constructor(land, { width = null, height = CONFIG.canvas.height, clear = () => false } = {}) {
    this.look = MEMORY_LANDS[land];
    const left = width === null ? -ScreenFit.side : 0;
    const right = width ?? CONFIG.canvas.width - ScreenFit.side;
    this.width = right - left;
    this.height = height;
    const random = new SeededRandom(this.look.seed);
    const spot = () => ({ x: random.range(left, right), y: random.range(60, height), size: random.range(0.7, 1.5), turn: random.range(-0.4, 0.4) });
    this.tufts = Array.from({ length: this.look.tufts }, spot);
    this.trees = Array.from({ length: this.look.trees * 4 }, spot).filter((tree) => !clear(tree)).slice(0, this.look.trees).sort((a, b) => a.y - b.y);
  }

  render(ctx, camera, focus) {
    const { width, height } = CONFIG.canvas;
    const { inner, outer, tuft, pebble } = this.look;
    const glow = ctx.createRadialGradient(focus.x, focus.y, 60, focus.x, focus.y, 900);
    glow.addColorStop(0, inner);
    glow.addColorStop(1, outer);
    ctx.fillStyle = glow;
    ctx.fillRect(camera.x, camera.y, width, height);
    ctx.save();
    ctx.lineCap = 'round';
    this.tufts.filter((spot) => MemoryGround.seen(spot, camera, 20)).forEach(({ x, y, size, turn }, index) => {
      ctx.globalAlpha = 0.55;
      if (index % 4 === 0) {
        ctx.fillStyle = pebble;
        ctx.beginPath();
        ctx.ellipse(x, y, 9 * size, 5 * size, turn, 0, TAU);
        ctx.fill();
        return;
      }
      ctx.strokeStyle = tuft;
      ctx.lineWidth = 2;
      ctx.beginPath();
      [-5, 0, 5].forEach((lean) => {
        ctx.moveTo(x + lean * 0.4, y);
        ctx.lineTo(x + lean * size, y - 9 * size);
      });
      ctx.stroke();
    });
    ctx.restore();
  }

  static seen({ x, y }, camera, margin) {
    const { width, height } = CONFIG.canvas;
    return x > camera.x - margin && x < camera.x + width + margin && y > camera.y - margin && y < camera.y + height + margin;
  }

  tree(ctx, { x, y, size }, time, scale = 1) {
    const { leaves, trunk } = this.look;
    const sway = Math.sin(time * 0.9 + x) * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * scale, size * scale);
    ctx.fillStyle = 'rgba(8, 8, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 32, 9, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = trunk;
    ctx.fillRect(-6, -42, 12, 44);
    [[-20, -52, 24], [20, -54, 23], [0, -78, 28]].forEach(([left, top, radius], index) => {
      ctx.fillStyle = leaves[index];
      ctx.beginPath();
      ctx.arc(left + sway * (1 + index * 0.4), top, radius, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  static vignette(ctx, strength = 0.75) {
    const { width, height } = CONFIG.canvas;
    const shade = ctx.createRadialGradient(width / 2, height / 2, height * 0.36, width / 2, height / 2, width * 0.62);
    shade.addColorStop(0, `${MEMORY_RULES.vignette}00`);
    shade.addColorStop(1, MEMORY_RULES.vignette);
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
