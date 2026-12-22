import { CONFIG } from '../data/config.js';

export class BorderRenderer {
  constructor(map, random, look) {
    this.look = look;
    this.map = map;
    const { border, cliffs } = this.settings;
    this.depth = cliffs.frontDepth;
    this.outer = {
      left: -border.thickness,
      top: -border.thickness - this.depth,
      right: map.width + border.thickness,
      bottom: map.height + border.thickness,
    };
    this.buildEdge(random.fork(1));
    this.cracks = this.createCracks(random.fork(2));
    this.moss = this.createMoss(random.fork(3));
    this.mountains = this.createMountains(random.fork(4));
    this.trees = this.createTrees(random.fork(5));
    this.boulders = this.createBoulders(random.fork(6));
  }

  get settings() {
    return this.look;
  }

  scaled(count) {
    return Math.round((count * (this.map.width + this.map.height) * 2) / this.settings.referencePerimeter);
  }

  buildEdge(random) {
    const { border } = this.settings;
    const { width, height } = this.map;
    const top = -this.depth;
    const jitter = () => random.range(0, border.edgeJitter);
    const along = (length) => {
      const steps = Math.max(1, Math.round(length / border.edgeSpacing));
      return Array.from({ length: steps }, (_, index) => (index / steps) * length);
    };
    this.topEdge = [...along(width).map((x) => ({ x, y: top - jitter() })), { x: width + jitter(), y: top - jitter() }];
    const right = along(height - top).slice(1).map((offset) => ({ x: width + jitter(), y: top + offset }));
    const bottom = along(width).map((offset) => ({ x: width - offset, y: height + jitter() }));
    const left = along(height - top).map((offset) => ({ x: -jitter(), y: height - offset }));
    this.innerEdge = [...this.topEdge, ...right, ...bottom, ...left];
  }

  createCracks(random) {
    const { border } = this.settings;
    const cracks = [];
    for (let x = border.crackSpacing / 2; x < this.map.width; x += border.crackSpacing) {
      cracks.push({ x: x + random.range(-border.crackJitter, border.crackJitter), lean: random.range(-border.crackLean, border.crackLean), length: random.range(border.crackLength.min, border.crackLength.max) * this.depth });
    }
    return cracks;
  }

  createMoss(random) {
    const { border } = this.settings;
    return Array.from({ length: this.scaled(border.mossCount) }, () => {
      const point = this.bandPoint(random, border.mossMargin, border.thickness - border.mossMargin);
      return { ...point, radius: random.range(border.mossRadius.min, border.mossRadius.max), squash: random.range(border.mossSquash.min, border.mossSquash.max), rotation: random.range(0, Math.PI) };
    });
  }

  createBoulders(random) {
    const { boulders, thickness } = this.settings.border;
    return Array.from({ length: this.scaled(boulders.count) }, () => {
      const center = this.bandPoint(random, boulders.maxRadius, thickness - boulders.maxRadius);
      const radius = random.range(boulders.minRadius, boulders.maxRadius);
      const count = random.int(boulders.minVertices, boulders.maxVertices);
      const start = random.next() * Math.PI * 2;
      const points = Array.from({ length: count }, (_, index) => {
        const angle = start + (index / count) * Math.PI * 2;
        const distance = radius * (1 - random.range(0, boulders.roughness));
        return { x: center.x + Math.cos(angle) * distance, y: center.y + Math.sin(angle) * distance * 0.8 };
      });
      return { ...center, radius, points };
    }).sort((a, b) => a.y - b.y);
  }

  createTrees(random) {
    const { border } = this.settings;
    const { tree } = border;
    const trees = Array.from({ length: this.scaled(border.treeCount) }, () => ({
      ...this.bandPoint(random, tree.minDistance, tree.maxDistance),
      radius: random.range(tree.minRadius, tree.maxRadius),
    }));
    return trees.sort((a, b) => a.y - b.y);
  }

  bandPoint(random, minDistance, maxDistance) {
    const { width, height } = this.map;
    const { thickness } = this.settings.border;
    const lengths = [width + thickness * 2, height, width + thickness * 2, height];
    const total = lengths.reduce((sum, length) => sum + length, 0);
    let roll = random.next() * total;
    const distance = random.range(minDistance, maxDistance);
    const side = lengths.findIndex((length) => (roll -= length) < 0);
    const along = random.next();
    if (side === 0) return { x: -thickness + along * lengths[0], y: -this.depth - distance };
    if (side === 1) return { x: width + distance, y: along * height };
    if (side === 2) return { x: -thickness + along * lengths[2], y: height + distance };
    return { x: -distance, y: along * height };
  }

  createMountains(random) {
    const { border } = this.settings;
    const sides = [
      { length: this.map.width, place: (u, v) => ({ x: u, y: -this.depth - v }) },
      { length: this.map.height, place: (u, v) => ({ x: this.map.width + v, y: u }) },
      { length: this.map.width, place: (u, v) => ({ x: u, y: this.map.height + v }) },
      { length: this.map.height, place: (u, v) => ({ x: -v, y: u }) },
    ];
    return border.mountainLayers.map((layer, index) => ({
      color: this.settings.palette.mountains[index],
      ranges: sides.map((side, sideIndex) => ({ ...this.createRange(side, layer, random), side: sideIndex })),
    }));
  }

  createRange(side, layer, random) {
    const { border } = this.settings;
    const base = border.thickness - border.mountainBaseOverlap;
    const extent = border.thickness + layer.reach;
    const peaks = [];
    let u = -extent;
    while (u < side.length + extent) {
      const width = layer.peakWidth * random.range(border.peakWidthVariation.min, border.peakWidthVariation.max);
      const height = layer.reach * random.range(layer.minHeight, layer.maxHeight);
      peaks.push({
        valley: side.place(u, border.thickness + layer.reach * random.range(border.valleyReach.min, border.valleyReach.max)),
        peak: side.place(u + width / 2, border.thickness + height),
        snowNotch: random.range(border.snowNotch.min, border.snowNotch.max),
      });
      u += width;
    }
    const end = side.place(u, border.thickness + layer.reach * 0.1);
    return { start: side.place(-extent, base), finish: side.place(u, base), end, peaks };
  }

  renderBackdrop(ctx, view) {
    const { border, palette } = this.settings;
    const offsets = this.parallaxOffsets(view, 1 - border.mountainParallax);
    for (const layer of this.mountains) {
      for (const range of layer.ranges) {
        ctx.save();
        ctx.translate(offsets[range.side].x, offsets[range.side].y);
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.moveTo(range.start.x, range.start.y);
        range.peaks.forEach(({ valley, peak }) => {
          ctx.lineTo(valley.x, valley.y);
          ctx.lineTo(peak.x, peak.y);
        });
        ctx.lineTo(range.end.x, range.end.y);
        ctx.lineTo(range.finish.x, range.finish.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = palette.snow;
        range.peaks.forEach(({ peak, valley, snowNotch }, index) => {
          const next = range.peaks[index + 1]?.valley ?? range.end;
          this.renderSnow(ctx, peak, valley, next, snowNotch);
        });
        ctx.restore();
      }
    }
  }

  parallaxOffsets(view, shift) {
    const margin = CONFIG.mapVisuals.cameraEdgeMargin;
    const width = view.right - view.left;
    const height = view.bottom - view.top;
    const centerX = (view.left + view.right) / 2;
    const centerY = (view.top + view.bottom) / 2;
    const alongX = (centerX - this.map.width / 2) * shift;
    const alongY = (centerY - this.map.height / 2) * shift;
    return [
      { x: alongX, y: (centerY - (-margin + height / 2)) * shift },
      { x: (centerX - (this.map.width + margin - width / 2)) * shift, y: alongY },
      { x: alongX, y: (centerY - (this.map.height + margin - height / 2)) * shift },
      { x: (centerX - (-margin + width / 2)) * shift, y: alongY },
    ];
  }

  renderSnow(ctx, peak, before, after, notch) {
    const share = this.settings.border.snowShare;
    const left = { x: peak.x + (before.x - peak.x) * share, y: peak.y + (before.y - peak.y) * share };
    const right = { x: peak.x + (after.x - peak.x) * share, y: peak.y + (after.y - peak.y) * share };
    const middle = {
      x: left.x + (right.x - left.x) * notch + (peak.x - (left.x + right.x) / 2) * 0.35,
      y: left.y + (right.y - left.y) * notch + (peak.y - (left.y + right.y) / 2) * 0.35,
    };
    ctx.beginPath();
    ctx.moveTo(peak.x, peak.y);
    ctx.lineTo(left.x, left.y);
    ctx.lineTo(middle.x, middle.y);
    ctx.lineTo(right.x, right.y);
    ctx.closePath();
    ctx.fill();
  }

  bandPath(ctx, offsetX, offsetY) {
    const { left, top, right, bottom } = this.outer;
    ctx.beginPath();
    ctx.rect(left + offsetX, top + offsetY, right - left, bottom - top);
    this.innerEdge.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x + offsetX, point.y + offsetY);
      else ctx.lineTo(point.x + offsetX, point.y + offsetY);
    });
    ctx.closePath();
  }

  renderWall(ctx, view) {
    const { palette, shadow, cliffs } = this.settings;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.map.width, this.map.height);
    ctx.clip();
    ctx.globalAlpha = shadow.opacity;
    ctx.fillStyle = palette.tealShadow;
    this.bandPath(ctx, shadow.x, shadow.y + this.depth);
    ctx.fill('evenodd');
    ctx.restore();

    const gradient = ctx.createLinearGradient(0, -this.depth - this.settings.border.edgeJitter, 0, 0);
    gradient.addColorStop(0, palette.stoneSide);
    gradient.addColorStop(1, palette.stoneShadow);
    const { left, top, right, bottom } = this.outer;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    ctx.fillStyle = gradient;
    this.bandPath(ctx, 0, this.depth);
    ctx.fill('evenodd');
    this.bandPath(ctx, 0, this.depth);
    ctx.clip('evenodd');
    ctx.strokeStyle = palette.stoneDeep;
    ctx.lineWidth = cliffs.crackWidth;
    ctx.lineCap = 'round';
    for (const crack of this.cracks) {
      if (crack.x < view.left - 20 || crack.x > view.right + 20) continue;
      ctx.beginPath();
      ctx.moveTo(crack.x, 0);
      ctx.lineTo(crack.x + crack.lean, -crack.length);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = palette.stoneTop;
    this.bandPath(ctx, 0, 0);
    ctx.fill('evenodd');
    this.renderMoss(ctx, view);
    this.renderBoulders(ctx, view);

    ctx.strokeStyle = palette.stoneDeep;
    ctx.lineWidth = cliffs.outlineWidth;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    this.innerEdge.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    this.topEdge.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y + this.depth);
      else ctx.lineTo(point.x, point.y + this.depth);
    });
    ctx.stroke();
  }

  renderMoss(ctx, view) {
    const { palette, cliffs } = this.settings;
    ctx.save();
    this.bandPath(ctx, 0, 0);
    ctx.clip('evenodd');
    ctx.globalAlpha = cliffs.moss.opacity;
    ctx.fillStyle = palette.moss;
    for (const patch of this.moss) {
      if (!this.onScreen(patch, patch.radius, view)) continue;
      ctx.beginPath();
      ctx.ellipse(patch.x, patch.y, patch.radius, patch.radius * patch.squash, patch.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderBoulders(ctx, view) {
    const { palette, cliffs, border } = this.settings;
    const { depth } = border.boulders;
    ctx.lineWidth = cliffs.outlineWidth;
    ctx.lineJoin = 'round';
    for (const boulder of this.boulders) {
      if (!this.onScreen(boulder, boulder.radius + depth, view)) continue;
      ctx.fillStyle = palette.stoneShadow;
      ctx.strokeStyle = palette.stoneDeep;
      this.pointsPath(ctx, boulder.points, 0, depth);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.stoneSide;
      this.pointsPath(ctx, boulder.points, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.stoneTop;
      ctx.beginPath();
      ctx.ellipse(boulder.x - boulder.radius * 0.2, boulder.y - boulder.radius * 0.2, boulder.radius * 0.45, boulder.radius * 0.3, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  pointsPath(ctx, points, offsetX, offsetY) {
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x + offsetX, point.y + offsetY);
      else ctx.lineTo(point.x + offsetX, point.y + offsetY);
    });
    ctx.closePath();
  }

  renderTrees(ctx, view) {
    const { palette, shadow, border } = this.settings;
    const { tree } = border;
    for (const { x, y, radius } of this.trees) {
      if (!this.onScreen({ x, y }, radius * 2.5, view)) continue;
      const trunkHeight = radius * tree.trunkHeight;
      const canopyY = y - trunkHeight - radius * 0.6;
      ctx.save();
      ctx.globalAlpha = shadow.opacity;
      ctx.fillStyle = palette.tealShadow;
      ctx.beginPath();
      ctx.ellipse(x + shadow.x, canopyY + shadow.y + trunkHeight, radius, radius * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = palette.trunk;
      ctx.strokeStyle = palette.stoneDeep;
      ctx.lineWidth = tree.outlineWidth;
      const trunkWidth = radius * tree.trunkWidth;
      ctx.beginPath();
      ctx.rect(x - trunkWidth / 2, y - trunkHeight - radius * 0.2, trunkWidth, trunkHeight + radius * 0.2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = palette.grassDark;
      ctx.strokeStyle = palette.tealShadow;
      ctx.beginPath();
      ctx.arc(x, canopyY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.grass;
      ctx.beginPath();
      ctx.arc(x - radius * 0.12, canopyY - radius * 0.15, radius * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.grassLight;
      ctx.beginPath();
      ctx.arc(x - radius * 0.3, canopyY - radius * 0.32, radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  onScreen(point, margin, view) {
    return point.x + margin >= view.left && point.x - margin <= view.right && point.y + margin >= view.top && point.y - margin <= view.bottom;
  }
}
