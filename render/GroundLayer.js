import { CONFIG } from '../data/config.js';

export class GroundLayer {
  constructor(map, random, createCanvas) {
    this.map = map;
    this.createCanvas = createCanvas;
    this.chunks = new Map();
    this.blobs = this.createBlobs(random);
  }

  get settings() {
    return CONFIG.mapVisuals;
  }

  createBlobs(random) {
    const { ground, palette } = this.settings;
    const tones = [palette.grassLight, palette.grassDark, palette.tealShadow];
    return Array.from({ length: ground.blobCount }, () => ({
      x: random.range(0, this.map.width),
      y: random.range(0, this.map.height),
      radius: random.range(ground.minRadius, ground.maxRadius),
      opacity: random.range(ground.minOpacity, ground.maxOpacity),
      color: random.pick(tones),
    }));
  }

  render(ctx, view) {
    const { ground, palette, border } = this.settings;
    const bleed = border.edgeJitter + border.edgeSpacing;
    ctx.fillStyle = palette.grass;
    ctx.fillRect(-bleed, -bleed, this.map.width + bleed * 2, this.map.height + bleed * 2);
    const size = ground.chunkSize;
    const firstColumn = Math.max(0, Math.floor(view.left / size));
    const lastColumn = Math.min(Math.ceil(this.map.width / size) - 1, Math.floor(view.right / size));
    const firstRow = Math.max(0, Math.floor(view.top / size));
    const lastRow = Math.min(Math.ceil(this.map.height / size) - 1, Math.floor(view.bottom / size));
    for (let column = firstColumn; column <= lastColumn; column++) {
      for (let row = firstRow; row <= lastRow; row++) {
        ctx.drawImage(this.chunk(column, row), column * size, row * size);
      }
    }
  }

  chunk(column, row) {
    const key = `${column},${row}`;
    if (!this.chunks.has(key)) this.chunks.set(key, this.paintChunk(column, row));
    return this.chunks.get(key);
  }

  paintChunk(column, row) {
    const { ground, palette } = this.settings;
    const size = ground.chunkSize;
    const left = column * size;
    const top = row * size;
    const width = Math.min(size, this.map.width - left);
    const height = Math.min(size, this.map.height - top);
    const canvas = this.createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = palette.grass;
    ctx.fillRect(0, 0, width, height);
    for (const blob of this.blobs) {
      const x = blob.x - left;
      const y = blob.y - top;
      if (x + blob.radius < 0 || y + blob.radius < 0 || x - blob.radius > width || y - blob.radius > height) continue;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, blob.radius);
      gradient.addColorStop(0, blob.color);
      gradient.addColorStop(1, `${blob.color}00`);
      ctx.globalAlpha = blob.opacity;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, blob.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return canvas;
  }
}
