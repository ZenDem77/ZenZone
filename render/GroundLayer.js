import { BIOME_SHAPE } from '../data/biomes.js';
import { GroundMarks } from './GroundMarks.js';
import { TerrainPainter } from './TerrainPainter.js';

export class GroundLayer {
  constructor(map, random, createCanvas, look) {
    this.look = look;
    this.terrain = this.terrainFor(map, look);
    this.map = map;
    this.createCanvas = createCanvas;
    this.chunks = new Map();
    this.blobs = this.createBlobs(random);
    this.zones = map.biomes.map((biome, index) => ({ biome, look: biome.look, terrain: this.terrainFor(map, biome.look), marks: new GroundMarks(map, biome, random.fork(50 + index)) }));
  }

  terrainFor(map, look) {
    return map.landscape ? new TerrainPainter(map, look) : null;
  }

  get settings() {
    return this.look;
  }

  createBlobs(random) {
    const { ground } = this.settings;
    const tones = ['grassLight', 'grassDark', 'tealShadow'];
    const scale = (this.map.width * this.map.height) / this.settings.referenceArea;
    return Array.from({ length: Math.round(ground.blobCount * scale) }, () => ({
      x: random.range(0, this.map.width),
      y: random.range(0, this.map.height),
      radius: random.range(ground.minRadius, ground.maxRadius),
      opacity: random.range(ground.minOpacity, ground.maxOpacity),
      tone: random.pick(tones),
    }));
  }

  render(ctx, view) {
    const { ground, palette, border } = this.settings;
    const bleed = border.edgeJitter + border.edgeSpacing;
    ctx.fillStyle = palette.grass;
    ctx.fillRect(-bleed, -bleed, this.map.width + bleed * 2, this.map.height + bleed * 2);
    for (const { biome, look } of this.zones) {
      if (biome.cover(view) === 'none') continue;
      biome.clip(ctx, () => {
        ctx.fillStyle = look.palette.grass;
        ctx.fillRect(-bleed, -bleed, this.map.width + bleed * 2, this.map.height + bleed * 2);
      });
    }
    const size = ground.chunkSize;
    for (const [column, row] of this.chunksIn(view)) ctx.drawImage(this.chunk(column, row), column * size, row * size);
  }

  chunksIn(view) {
    const size = this.settings.ground.chunkSize;
    const list = [];
    for (let column = Math.max(0, Math.floor(view.left / size)); column <= Math.min(Math.ceil(this.map.width / size) - 1, Math.floor(view.right / size)); column++) {
      for (let row = Math.max(0, Math.floor(view.top / size)); row <= Math.min(Math.ceil(this.map.height / size) - 1, Math.floor(view.bottom / size)); row++) list.push([column, row]);
    }
    return list;
  }

  prepare(view, index) {
    const at = this.chunksIn(view)[index];
    if (at) this.chunk(...at);
  }

  chunk(column, row) {
    const key = `${column},${row}`;
    const canvas = this.chunks.get(key) ?? this.paintChunk(column, row);
    this.chunks.delete(key);
    this.chunks.set(key, canvas);
    if (this.chunks.size > this.settings.ground.maxChunks) this.chunks.delete(this.chunks.keys().next().value);
    return canvas;
  }

  paintChunk(column, row) {
    const size = this.settings.ground.chunkSize;
    const left = column * size;
    const top = row * size;
    const width = Math.min(size, this.map.width - left);
    const height = Math.min(size, this.map.height - top);
    const area = { left, top, width, height, right: left + width, bottom: top + height };
    const zones = this.zones.map((zone) => ({ ...zone, cover: zone.biome.cover(area) })).filter(({ cover }) => cover !== 'none');
    const canvas = this.createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!zones.some(({ cover }) => cover === 'inside')) this.paintLayer(ctx, area, this);
    for (const zone of zones) {
      if (zone.cover === 'inside') this.paintLayer(ctx, area, zone);
      else ctx.drawImage(this.paintEdge(area, zone), 0, 0);
    }
    return canvas;
  }

  paintEdge(area, zone) {
    const layer = this.createCanvas(area.width, area.height);
    const ctx = layer.getContext('2d');
    this.paintLayer(ctx, area, zone);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(this.paintMask(area, zone.biome), 0, 0);
    return layer;
  }

  paintMask({ left, top, width, height }, biome) {
    const { blend, softSteps } = BIOME_SHAPE;
    const mask = this.createCanvas(width, height);
    const ctx = mask.getContext('2d');
    ctx.translate(-left, -top);
    for (let step = 1; step <= softSteps; step++) {
      biome.trace(ctx, blend / 2 - (blend * step) / softSteps);
      ctx.globalAlpha = 1 / (softSteps - step + 1);
      ctx.fill();
    }
    return mask;
  }

  paintLayer(ctx, area, { look, terrain, marks }) {
    const { palette } = look;
    const { left, top, width, height } = area;
    ctx.save();
    ctx.fillStyle = palette.grass;
    ctx.fillRect(0, 0, width, height);
    for (const blob of this.blobs) {
      const x = blob.x - left;
      const y = blob.y - top;
      if (x + blob.radius < 0 || y + blob.radius < 0 || x - blob.radius > width || y - blob.radius > height) continue;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, blob.radius);
      gradient.addColorStop(0, palette[blob.tone]);
      gradient.addColorStop(1, `${palette[blob.tone]}00`);
      ctx.globalAlpha = blob.opacity;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, blob.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.translate(-left, -top);
    marks?.paint(ctx, area);
    terrain?.paint(ctx);
    terrain?.paintDecor(ctx);
    ctx.restore();
  }
}
