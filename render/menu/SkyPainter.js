import { CONFIG } from '../../data/config.js';
import { MENU_SCENE } from '../../data/menuScene.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;

export class SkyPainter {
  constructor() {
    const { stars, seed, world } = MENU_SCENE;
    const random = new SeededRandom(seed);
    this.stars = Array.from({ length: stars.count }, () => ({ x: random.next() * CONFIG.canvas.width, y: random.next() * stars.floor, size: random.range(stars.minSize, stars.maxSize), phase: random.next() * TAU }));
    this.lands = Array.from({ length: world.lands }, () => ({ angle: random.next() * TAU, distance: random.range(0.1, 0.85), size: random.range(0.14, 0.34), flat: random.range(0.45, 0.8), turn: random.next() * Math.PI }));
    this.comets = random.fork(5);
    this.comet = null;
    this.nextComet = MENU_SCENE.comet.every / 2;
  }

  update(time) {
    const { every, life } = MENU_SCENE.comet;
    if (this.comet && time - this.comet.from > life) this.comet = null;
    if (time < this.nextComet) return;
    this.comet = { from: time, x: this.comets.range(250, 1000), y: this.comets.range(30, 190) };
    this.nextComet = time + every * this.comets.range(0.6, 1.4);
  }

  render(ctx, theme, time, shift) {
    const { width, height } = CONFIG.canvas;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    theme.sky.forEach((color, index) => sky.addColorStop([0, 0.38, 0.68, 0.88][index], color));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    this.renderStars(ctx, theme, time);
    this.renderComet(ctx, theme, time);
    this.renderWorld(ctx, theme, time, shift);
  }

  renderStars(ctx, theme, time) {
    ctx.save();
    ctx.fillStyle = theme.star;
    for (const { x, y, size, phase } of this.stars) {
      ctx.globalAlpha = theme.stars * (1 - y / MENU_SCENE.stars.floor) * (0.35 + 0.65 * Math.sin(time * MENU_SCENE.stars.twinkle + phase) ** 2);
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  renderComet(ctx, theme, time) {
    if (!this.comet) return;
    const { life, length, travel, width } = MENU_SCENE.comet;
    const share = Math.max(0, Math.min(1, (time - this.comet.from) / life));
    const x = this.comet.x - travel * share;
    const y = this.comet.y + travel * share * 0.42;
    const tail = ctx.createLinearGradient(x, y, x + length, y - length * 0.42);
    tail.addColorStop(0, theme.star);
    tail.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.globalAlpha = theme.stars * Math.sin(share * Math.PI);
    ctx.strokeStyle = tail;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y - length * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  renderWorld(ctx, theme, time, shift) {
    const { x, y, radius, depth, spin, halo } = MENU_SCENE.world;
    ctx.save();
    ctx.translate(x + shift.x * depth, y + shift.y * depth);
    const glow = ctx.createRadialGradient(0, 0, radius * 0.8, 0, 0, radius * halo);
    glow.addColorStop(0, theme.halo);
    glow.addColorStop(1, `${theme.halo}00`);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * halo, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.clip();
    const body = ctx.createRadialGradient(-radius * 0.4, radius * 0.3, radius * 0.1, 0, 0, radius * 1.2);
    body.addColorStop(0, theme.world[0]);
    body.addColorStop(1, theme.world[1]);
    ctx.fillStyle = body;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.rotate(time * spin);
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = theme.land;
    for (const { angle, distance, size, flat, turn } of this.lands) {
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * distance * radius, Math.sin(angle) * distance * radius, size * radius, size * flat * radius, turn, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
