import { CONFIG } from '../../data/config.js';
import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;
const { coil: COIL, under: UNDER, drips: DRIPS } = KIYO_FEEL;

export class LakeLens {
  constructor() {
    this.reset();
  }

  reset() {
    this.closer = 1;
    this.deep = 0;
    this.time = 0;
    this.drops = [];
    this.sunk = null;
  }

  static between([least, most]) {
    return least + Math.random() * (most - least);
  }

  update(dt, world, grip) {
    this.time += dt;
    const held = grip && !grip.finished && !world.cinematic ? grip : null;
    const wanted = held && !held.dragTo ? COIL.closer[Math.min(held.squeezed, COIL.closer.length - 1)] : 1;
    this.closer += (wanted - this.closer) * (1 - Math.exp(-COIL.ease * dt));
    world.camera.closer = this.closer;
    this.dive(dt, world, held?.dragTo ? held : null);
    this.drops.forEach((drop) => LakeLens.slide(drop, dt));
    this.drops = this.drops.filter(({ age, life }) => age < life);
  }

  dive(dt, world, grip) {
    const { from, to, down, up } = UNDER;
    const below = grip !== null && grip.share >= from && grip.share <= to;
    if (below && this.sunk !== grip) {
      this.sunk = grip;
      world.muffle(grip.lasts * (to - from));
      world.sound('kiyoUnder');
    }
    this.deep = Math.max(0, Math.min(1, this.deep + (below ? dt / down : -dt / up)));
  }

  drench() {
    const { count, margin, life, size } = DRIPS;
    const { width, height } = CONFIG.canvas;
    const total = Math.round(LakeLens.between(count) * Math.max(0.5, Smoothness.look.sparks));
    for (let index = 0; index < total; index++) {
      const inside = Math.random() ** 1.6 * margin * 0.9;
      this.drops.push({ x: index % 2 ? inside : width - inside, y: Math.random() * height * 0.75, size: LakeLens.between(size), life: LakeLens.between(life), age: 0, run: 0, wild: Math.random() * 9 });
    }
  }

  static slide(drop, dt) {
    drop.age += dt;
    const step = DRIPS.slide * dt * (0.25 + Math.max(0, Math.sin(drop.age * 3.4 + drop.wild)) ** 2 * 1.9) * (drop.size / DRIPS.size[1]);
    drop.y += step;
    drop.run = Math.min(70, drop.run + step);
  }

  render(ctx) {
    if (this.deep > 0) this.renderDeep(ctx);
    if (this.drops.length > 0) this.renderDrops(ctx);
  }

  renderDeep(ctx) {
    const { width, height } = CONFIG.canvas;
    const { color, light, opacity, shafts } = UNDER;
    const { deep, time } = this;
    const shade = ctx.createRadialGradient(width / 2, height * 0.42, height * 0.06, width / 2, height * 0.5, width * 0.62);
    shade.addColorStop(0, light);
    shade.addColorStop(0.45, color);
    shade.addColorStop(1, '#00060d');
    ctx.save();
    ctx.globalAlpha = opacity * deep;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = light;
    for (let index = 0; index < shafts; index++) {
      const x = width * (0.24 + 0.17 * index) + Math.sin(time * 0.9 + index * 2) * 40;
      ctx.globalAlpha = 0.16 * deep * (0.6 + 0.4 * Math.sin(time * 1.7 + index));
      ctx.beginPath();
      ctx.moveTo(x, -10);
      ctx.lineTo(x + 50, -10);
      ctx.lineTo(x + 10 + index * 26, height * 0.8);
      ctx.lineTo(x - 120 + index * 26, height * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    this.renderBubbles(ctx);
    ctx.restore();
  }

  renderBubbles(ctx) {
    const { width, height } = CONFIG.canvas;
    const { bubbles, bubble, seed } = UNDER;
    const random = new SeededRandom(seed);
    ctx.strokeStyle = bubble;
    ctx.lineWidth = 2;
    const count = Math.round(bubbles * Math.max(0.4, Smoothness.look.sparks));
    for (let index = 0; index < count; index++) {
      const size = random.range(3, 15);
      const rise = (random.next() + this.time * random.range(0.5, 1.1)) % 1;
      const x = random.next() * width + Math.sin(this.time * 3 + index) * 12;
      ctx.globalAlpha = 0.6 * this.deep * Math.sin(Math.PI * rise);
      ctx.beginPath();
      ctx.arc(x, height * (1.05 - rise * 1.1), size, 0, TAU);
      ctx.stroke();
    }
  }

  renderDrops(ctx) {
    const { body, light, opacity, fade } = DRIPS;
    ctx.save();
    for (const { x, y, size, run, age, life } of this.drops) {
      const shown = Math.min(1, (life - age) / fade);
      const trail = ctx.createLinearGradient(0, y - run, 0, y);
      trail.addColorStop(0, `${body}00`);
      trail.addColorStop(1, body);
      ctx.globalAlpha = opacity * 0.5 * shown;
      ctx.fillStyle = trail;
      ctx.beginPath();
      ctx.moveTo(x - size * 0.18, y - run);
      ctx.lineTo(x + size * 0.18, y - run);
      ctx.lineTo(x + size * 0.5, y);
      ctx.lineTo(x - size * 0.5, y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = opacity * shown;
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(x, y - size * 1.5);
      ctx.bezierCurveTo(x + size * 0.5, y - size * 0.6, x + size * 0.66, y, x, y + size * 0.62);
      ctx.bezierCurveTo(x - size * 0.66, y, x - size * 0.5, y - size * 0.6, x, y - size * 1.5);
      ctx.fill();
      ctx.globalAlpha = 0.9 * shown;
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(x - size * 0.2, y - size * 0.2, size * 0.12, size * 0.26, 0.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
