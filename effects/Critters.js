import { CONFIG } from '../data/config.js';
import { MapRenderer } from '../render/MapRenderer.js';
import { PictureShelf } from '../render/PictureShelf.js';

const TAU = Math.PI * 2;

export class Critters {
  constructor(kind) {
    this.kind = kind;
    this.settings = CONFIG.wildlife[kind];
    this.time = 0;
    this.shelf = new PictureShelf();
    const { count, colors } = this.settings;
    this.list = Array.from({ length: count }, (_, index) => ({ x: Math.random(), y: Math.random(), phase: Math.random() * TAU, scareX: 0, scareY: 0, color: colors[index % colors.length] }));
  }

  static wrap(value, from, size) {
    return from + (((value - from) % size) + size) % size;
  }

  place(critter, view) {
    const { margin, drift, sway } = this.settings;
    const width = view.right - view.left + margin * 2;
    const height = view.bottom - view.top + margin * 2;
    const { phase } = critter;
    return {
      x: Critters.wrap(critter.x * width + this.time * drift * Math.cos(phase) + Math.sin(this.time * 0.7 + phase) * sway + critter.scareX, view.left - margin, width),
      y: Critters.wrap(critter.y * height + this.time * drift * Math.sin(phase) + Math.cos(this.time * 0.9 + phase * 2) * sway + critter.scareY, view.top - margin, height),
    };
  }

  update(realDt, view, player) {
    const { scare } = this.settings;
    this.time += realDt;
    for (const critter of this.list) {
      const at = this.place(critter, view);
      const distance = Math.hypot(at.x - player.x, at.y - player.y);
      if (distance >= scare.radius || distance === 0) continue;
      critter.scareX += ((at.x - player.x) / distance) * scare.speed * realDt;
      critter.scareY += ((at.y - player.y) / distance) * scare.speed * realDt;
    }
  }

  render(ctx, view, map) {
    ctx.save();
    for (const critter of this.list) {
      const at = this.place(critter, view);
      if (map.biomeAt(at)) continue;
      if (this.kind === 'firefly') this.renderFirefly(ctx, at, critter);
      else this.renderButterfly(ctx, at, critter);
    }
    ctx.restore();
  }

  static paintGlow(color, glow) {
    const picture = MapRenderer.createCanvas(glow * 2, glow * 2);
    const ctx = picture.getContext('2d');
    const gradient = ctx.createRadialGradient(glow, glow, 0, glow, glow, glow);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, `${color}00`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, glow * 2, glow * 2);
    return picture;
  }

  renderFirefly(ctx, { x, y }, { phase, color }) {
    const { size, glow } = this.settings;
    const light = Math.max(0, Math.sin(this.time * 1.5 + phase)) ** 1.5;
    if (light > 0) {
      ctx.globalAlpha = 0.5 * light;
      ctx.drawImage(this.shelf.take(color, () => Critters.paintGlow(color, glow)), x - glow, y - glow, glow * 2, glow * 2);
    }
    ctx.globalAlpha = 0.25 + 0.75 * light;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, TAU);
    ctx.fill();
  }

  renderButterfly(ctx, { x, y }, { phase, color }) {
    const { size, body } = this.settings;
    const flap = 0.25 + 0.75 * Math.abs(Math.sin(this.time * 9 + phase));
    ctx.save();
    ctx.translate(x, y + Math.sin(this.time * 5 + phase) * 4);
    ctx.rotate(Math.sin(this.time * 0.8 + phase) * 0.6);
    ctx.fillStyle = color;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * size * 0.75 * flap, -size * 0.4, size * 0.75 * flap, size * 0.8, side * 0.5, 0, TAU);
      ctx.ellipse(side * size * 0.55 * flap, size * 0.55, size * 0.5 * flap, size * 0.55, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = body;
    ctx.fillRect(-1, -size * 0.8, 2, size * 1.6);
    ctx.restore();
  }
}
