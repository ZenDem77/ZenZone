import { PictureShelf } from './PictureShelf.js';

export class CliffRenderer {
  constructor(obstacles, random, createCanvas, map) {
    this.look = map.look;
    this.createCanvas = createCanvas;
    this.pictures = new PictureShelf();
    this.formations = obstacles.map((obstacle) => {
      this.look = map.lookAt({ x: obstacle.x + obstacle.width / 2, y: obstacle.y + obstacle.height / 2 });
      return { obstacle, look: this.look, design: this.design(obstacle, random) };
    });
  }

  get settings() {
    return this.look;
  }

  depthOf(obstacle) {
    return obstacle.depth ?? this.settings.cliffs.frontDepth;
  }

  design(obstacle, random) {
    const { cliffs, palette } = this.settings;
    const pad = cliffs.padding;
    const frontDepth = this.depthOf(obstacle);
    const topHeight = obstacle.height - frontDepth;
    const top = this.irregularPolygon(pad, pad, obstacle.width, topHeight, cliffs.jitter, random);
    const crackCount = random.int(cliffs.minCracks, cliffs.maxCracks);
    const cracks = Array.from({ length: crackCount }, (_, index) => ({
      x: pad + obstacle.width * ((index + 0.5) / crackCount) + random.range(-cliffs.crackSpread, cliffs.crackSpread) * obstacle.width,
      lean: random.range(-cliffs.crackLean, cliffs.crackLean),
      length: random.range(cliffs.crackLength.min, cliffs.crackLength.max) * frontDepth,
    }));
    const mossWidth = obstacle.width * random.range(cliffs.moss.minWidth, cliffs.moss.maxWidth);
    const moss = {
      x: pad + random.range(0.2, 0.45) * obstacle.width,
      y: pad + random.range(0.25, 0.45) * topHeight,
      radiusX: mossWidth / 2,
      radiusY: Math.min(topHeight * 0.35, (mossWidth / 2) * cliffs.moss.heightRatio),
      rotation: random.range(-0.3, 0.3),
    };
    const tufts = [];
    const tones = [palette.grass, palette.grassLight, palette.grassDark];
    for (let x = pad + cliffs.tufts.spacing / 2; x < pad + obstacle.width; x += cliffs.tufts.spacing) {
      tufts.push({ x: x + random.range(-cliffs.tufts.jitter, cliffs.tufts.jitter), height: random.range(cliffs.tufts.minHeight, cliffs.tufts.maxHeight), color: random.pick(tones) });
    }
    return { top, cracks, moss, tufts, tier: obstacle.depth ? null : this.designTier(obstacle, topHeight, random) };
  }

  designTier(obstacle, topHeight, random) {
    const { cliffs } = this.settings;
    if (obstacle.width < cliffs.tier.minWidth) return null;
    const pad = cliffs.padding;
    const width = obstacle.width * cliffs.tier.scale;
    const available = topHeight - cliffs.jitter * 2 - cliffs.tier.raise;
    const height = Math.min(topHeight * cliffs.tier.scale, available);
    if (height <= cliffs.jitter * 2) return null;
    const x = pad + (obstacle.width - width) / 2 + random.range(-0.1, 0.1) * width;
    const y = pad + cliffs.jitter + (available - height) / 2;
    return this.irregularPolygon(x, y, width, height, cliffs.jitter / 2, random);
  }

  irregularPolygon(x, y, width, height, jitter, random) {
    const { cliffs } = this.settings;
    const count = random.int(cliffs.minVertices, cliffs.maxVertices);
    const perimeter = (width + height) * 2;
    const offset = random.next() * perimeter;
    const points = [];
    for (let i = 0; i < count; i++) {
      const raw = offset + (i / count) * perimeter + random.range(-0.25, 0.25) * (perimeter / count);
      let distance = ((raw % perimeter) + perimeter) % perimeter;
      const inset = random.range(0, jitter);
      if (distance < width) {
        points.push({ x: x + distance, y: y + inset });
        continue;
      }
      distance -= width;
      if (distance < height) {
        points.push({ x: x + width - inset, y: y + distance });
        continue;
      }
      distance -= height;
      if (distance < width) {
        points.push({ x: x + width - distance, y: y + height - inset });
        continue;
      }
      distance -= width;
      points.push({ x: x + inset, y: y + height - distance });
    }
    return points.sort((a, b) => this.perimeterOrder(a, x, y, width, height) - this.perimeterOrder(b, x, y, width, height));
  }

  perimeterOrder(point, x, y, width, height) {
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    return Math.atan2(point.y - centerY, point.x - centerX);
  }

  render(ctx, view) {
    const pad = this.settings.cliffs.padding;
    for (const formation of this.formations) {
      const { obstacle } = formation;
      if (obstacle.x + obstacle.width + pad < view.left || obstacle.x - pad > view.right) continue;
      if (obstacle.y + obstacle.height + pad < view.top || obstacle.y - pad > view.bottom) continue;
      ctx.drawImage(this.pictures.take(formation, () => this.paint(formation)), obstacle.x - pad, obstacle.y - pad);
    }
  }

  paint({ obstacle, look, design }) {
    this.look = look;
    const { cliffs, palette, shadow } = this.settings;
    const pad = cliffs.padding;
    const frontDepth = this.depthOf(obstacle);
    const canvas = this.createCanvas(obstacle.width + pad * 2, obstacle.height + pad * 2);
    const ctx = canvas.getContext('2d');
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.save();
    ctx.globalAlpha = shadow.opacity;
    ctx.fillStyle = palette.tealShadow;
    this.sweepPath(ctx, design.top, frontDepth, shadow.x, shadow.y);
    ctx.fill();
    ctx.restore();

    this.renderTufts(ctx, design.tufts, pad + obstacle.height);
    this.renderBlock(ctx, design.top, frontDepth, design.cracks, pad + obstacle.height);
    this.renderMoss(ctx, design.top, design.moss);
    if (design.tier) this.renderBlock(ctx, design.tier, cliffs.tier.raise, [], 0);
    return canvas;
  }

  renderBlock(ctx, top, depth, cracks, faceBottom) {
    const { cliffs, palette } = this.settings;
    const lowest = Math.max(...top.map((point) => point.y)) + depth;
    const highest = Math.min(...top.map((point) => point.y));
    const gradient = ctx.createLinearGradient(0, highest, 0, lowest);
    gradient.addColorStop(0, palette.stoneSide);
    gradient.addColorStop(1, palette.stoneShadow);
    ctx.fillStyle = gradient;
    this.sweepPath(ctx, top, depth, 0, 0);
    ctx.fill();
    ctx.strokeStyle = palette.stoneDeep;
    ctx.lineWidth = cliffs.outlineWidth;
    this.polygonPath(ctx, top, 0, depth);
    ctx.stroke();

    if (cracks.length > 0) {
      ctx.save();
      this.sweepPath(ctx, top, depth, 0, 0);
      ctx.clip();
      ctx.strokeStyle = palette.stoneDeep;
      ctx.lineWidth = cliffs.crackWidth;
      for (const crack of cracks) {
        ctx.beginPath();
        ctx.moveTo(crack.x, faceBottom);
        ctx.lineTo(crack.x + crack.lean, faceBottom - crack.length);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.fillStyle = palette.stoneTop;
    this.polygonPath(ctx, top, 0, 0);
    ctx.fill();
    ctx.strokeStyle = palette.stoneDeep;
    ctx.stroke();
  }

  renderMoss(ctx, top, moss) {
    const { cliffs, palette } = this.settings;
    ctx.save();
    this.polygonPath(ctx, top, 0, 0);
    ctx.clip();
    ctx.globalAlpha = cliffs.moss.opacity;
    ctx.fillStyle = palette.moss;
    ctx.beginPath();
    ctx.ellipse(moss.x, moss.y, moss.radiusX, moss.radiusY, moss.rotation, 0, Math.PI * 2);
    ctx.ellipse(moss.x + moss.radiusX * 0.6, moss.y + moss.radiusY * 0.4, moss.radiusX * 0.5, moss.radiusY * 0.7, moss.rotation, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderTufts(ctx, tufts, baseY) {
    const { cliffs } = this.settings;
    ctx.lineWidth = cliffs.tufts.lineWidth;
    for (const tuft of tufts) {
      ctx.strokeStyle = tuft.color;
      ctx.beginPath();
      for (const lean of [-0.45, 0, 0.45]) {
        ctx.moveTo(tuft.x, baseY + 2);
        ctx.lineTo(tuft.x + lean * tuft.height, baseY + 2 - tuft.height * (lean === 0 ? 1 : 0.8));
      }
      ctx.stroke();
    }
  }

  polygonPath(ctx, points, offsetX, offsetY) {
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x + offsetX, point.y + offsetY);
      else ctx.lineTo(point.x + offsetX, point.y + offsetY);
    });
    ctx.closePath();
  }

  sweepPath(ctx, points, depth, offsetX, offsetY) {
    const step = this.settings.cliffs.sweepStep;
    ctx.beginPath();
    for (let drop = 0; drop <= depth; drop += step) {
      points.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x + offsetX, point.y + offsetY + drop);
        else ctx.lineTo(point.x + offsetX, point.y + offsetY + drop);
      });
      ctx.closePath();
    }
  }
}
