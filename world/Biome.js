import { BIOMES, BIOME_SHAPE } from '../data/biomes.js';
import { MapLook } from '../render/MapLook.js';

export class Biome {
  constructor({ id, name, x, y, radiusX, radiusY, seed }) {
    Object.assign(this, { id, name, x, y, radiusX, radiusY, seed });
    this.settings = BIOMES[id];
    this.look = MapLook.create(id);
    this.seen = null;
  }

  get size() {
    return Math.min(this.radiusX, this.radiusY);
  }

  edge(angle) {
    return BIOME_SHAPE.waves.reduce((edge, { count, amount }, index) => edge + Math.sin(angle * count + this.seed * (index + 1)) * amount, 1);
  }

  static level(u, v) {
    const { power } = BIOME_SHAPE;
    return (Math.abs(u) ** power + Math.abs(v) ** power) ** (1 / power);
  }

  depth(point) {
    const u = (point.x - this.x) / this.radiusX;
    const v = (point.y - this.y) / this.radiusY;
    return (1 - Biome.level(u, v) / this.edge(Math.atan2(v, u))) * this.size;
  }

  contains(point) {
    return this.depth(point) > 0;
  }

  weight(point) {
    return Math.min(1, Math.max(0, this.depth(point) / BIOME_SHAPE.blend + 0.5));
  }

  cover(view) {
    const { left, top, right, bottom } = view;
    const { seen } = this;
    if (seen?.left === left && seen.top === top && seen.right === right && seen.bottom === bottom) return seen.cover;
    this.seen = { left, top, right, bottom, cover: this.measureCover(view) };
    return this.seen.cover;
  }

  measureCover({ left, top, right, bottom }) {
    const { probes, blend } = BIOME_SHAPE;
    const margin = blend / 2 + Math.max(right - left, bottom - top) / (probes - 1);
    let least = Infinity;
    let most = -Infinity;
    for (let column = 0; column < probes; column++) {
      for (let row = 0; row < probes; row++) {
        const depth = this.depth({ x: left + ((right - left) * column) / (probes - 1), y: top + ((bottom - top) * row) / (probes - 1) });
        least = Math.min(least, depth);
        most = Math.max(most, depth);
      }
    }
    if (most < -margin) return 'none';
    return least > margin ? 'inside' : 'edge';
  }

  trace(ctx, offset = 0) {
    const { steps } = BIOME_SHAPE;
    ctx.beginPath();
    for (let index = 0; index < steps; index++) {
      const angle = (index / steps) * Math.PI * 2;
      const u = Math.cos(angle);
      const v = Math.sin(angle);
      const reach = ((1 + offset / this.size) * this.edge(angle)) / Biome.level(u, v);
      const x = this.x + u * reach * this.radiusX;
      const y = this.y + v * reach * this.radiusY;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  clip(ctx, paint) {
    ctx.save();
    this.trace(ctx);
    ctx.clip();
    paint();
    ctx.restore();
  }
}
