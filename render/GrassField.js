import { CONFIG } from '../data/config.js';
import { Smoothness } from '../systems/Smoothness.js';
import { RectIndex } from '../world/RectIndex.js';
import { SpatialGrid } from './SpatialGrid.js';
import { PoissonDiskSampler } from './PoissonDiskSampler.js';

const GOLDEN_SHARE = 0.618034;

export class GrassField {
  constructor(map, random, look) {
    this.look = look;
    this.map = map;
    const settings = this.settings;
    const scale = (map.width * map.height) / settings.referenceArea;
    const detail = settings.detailLevels[settings.mapDetailLevel];
    const count = (base) => Math.round(base * scale);
    this.solid = new RectIndex(map.obstacles, settings.cellSize, settings.obstacleReach);
    this.patches = this.createPatches({
      stones: this.createStones(random.fork(1), count(settings.stones.count)),
      flowers: this.createFlowers(random.fork(2), count(settings.flowers.count)),
      tufts: this.createTufts(random.fork(3), count(detail.tufts)),
      pinwheels: this.createPinwheels(random.fork(4), count(settings.pinwheels.count)),
    });
  }

  get settings() {
    return this.look;
  }

  createPatches(plants) {
    return [null, ...this.map.biomes].map((biome) => {
      const grows = (kind) => (item, index) => this.map.biomeAt(item) === biome && (!biome || (index * GOLDEN_SHARE) % 1 < biome.settings.plants[kind]);
      const grids = Object.entries(plants).map(([kind, items]) => [kind, this.index(items.filter(grows(kind)))]);
      return { look: biome?.look ?? this.look, ...Object.fromEntries(grids) };
    });
  }

  index(items) {
    return new SpatialGrid(items, this.settings.cellSize);
  }

  isOpen(point, margin) {
    const gap = margin + this.settings.obstaclePadding;
    if (this.map.ponds.some((pond) => pond.contains(point, pond.shoreWidth + margin + CONFIG.water.decorGap))) return false;
    if (this.map.landscape && !this.map.landscape.growsAt(point)) return false;
    return !this.solid.near(point).some((rect) =>
      point.x > rect.x - gap && point.x < rect.x + rect.width + gap && point.y > rect.y - gap && point.y < rect.y + rect.height + gap);
  }

  openPoint(random, margin) {
    for (let attempt = 0; attempt < this.settings.placementTries; attempt++) {
      const point = { x: random.range(margin, this.map.width - margin), y: random.range(margin, this.map.height - margin) };
      if (this.isOpen(point, margin)) return point;
    }
    return null;
  }

  spacedPoints(random, count, margin) {
    if (this.map.landscape) return this.scatteredPoints(random, count, margin);
    const { grassMinSpacing, poissonSampling } = this.settings;
    const bounds = { left: margin, top: margin, right: this.map.width - margin, bottom: this.map.height - margin };
    const sampler = new PoissonDiskSampler(bounds, (point) => this.isOpen(point, margin), poissonSampling);
    return sampler.sampleCount(random, count, grassMinSpacing);
  }

  scatteredPoints(random, count, margin) {
    const { width, height } = this.map;
    const cell = Math.sqrt((width * height) / count);
    const points = [];
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        const point = { x: x + random.range(0, cell), y: y + random.range(0, cell) };
        const inside = point.x > margin && point.y > margin && point.x < width - margin && point.y < height - margin;
        if (inside && this.isOpen(point, margin)) points.push(point);
      }
    }
    return points;
  }

  createMany(count, random, margin, build) {
    const items = [];
    for (let i = 0; i < count; i++) {
      const point = this.openPoint(random, margin);
      if (point) items.push(build(point));
    }
    return items;
  }

  createStones(random, count) {
    const { stones } = this.settings;
    return this.createMany(count, random, stones.maxSize, (point) => {
      const radius = random.range(stones.minSize, stones.maxSize) / 2;
      const vertices = random.int(stones.minVertices, stones.maxVertices);
      const start = random.next() * Math.PI * 2;
      const points = Array.from({ length: vertices }, (_, index) => {
        const angle = start + (index / vertices) * Math.PI * 2;
        const distance = radius * (1 - random.range(0, stones.roughness));
        return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance * 0.8 };
      });
      return { ...point, radius, points };
    });
  }

  createFlowers(random, count) {
    const { flowers } = this.settings;
    return this.createMany(count, random, flowers.maxPetalRadius * 3, (point) => {
      const petals = random.int(flowers.minPetals, flowers.maxPetals);
      const radius = random.range(flowers.minPetalRadius, flowers.maxPetalRadius);
      const start = random.next() * Math.PI * 2;
      return {
        ...point,
        color: random.int(0, flowers.colors.length - 1),
        radius,
        petals: Array.from({ length: petals }, (_, index) => {
          const angle = start + (index / petals) * Math.PI * 2;
          return { x: point.x + Math.cos(angle) * flowers.petalDistance, y: point.y + Math.sin(angle) * flowers.petalDistance };
        }),
      };
    });
  }

  createTufts(random, count) {
    const { grass, palette } = this.settings;
    const tones = [palette.grassLight, palette.grassDark, palette.tealShadow];
    const toRadians = Math.PI / 180;
    const wave = { x: Math.cos(grass.waveAngle), y: Math.sin(grass.waveAngle) };
    return this.spacedPoints(random.fork(1), count, grass.maxHeight).map((point, index) => ({
      ...point,
      rank: (index * GOLDEN_SHARE) % 1,
      color: random.int(0, tones.length - 1),
      phase: ((point.x * wave.x + point.y * wave.y) / grass.waveLength) * Math.PI * 2,
      blades: [-1, 0, 1].map((side) => ({
        offset: side * grass.bladeSpacing + random.range(-0.5, 0.5),
        lean: side * grass.bladeLean + random.range(-4, 4) * toRadians,
        height: random.range(grass.minHeight, grass.maxHeight),
      })),
      direction: 1,
      amount: 0,
      pressedAt: null,
      releasedAt: null,
      from: 0,
    }));
  }

  createPinwheels(random, count) {
    const { pinwheels } = this.settings;
    return this.createMany(count, random, pinwheels.radius * 2, (point) => ({
      ...point,
      phase: random.next() * Math.PI * 2,
    }));
  }

  near(kind, point, radius) {
    const view = { left: point.x, right: point.x, top: point.y, bottom: point.y };
    return this.patches.flatMap((patch) => patch[kind].query(view, radius)).find((item) => Math.hypot(item.x - point.x, item.y - point.y) <= radius) ?? null;
  }

  hasPlantNear(point, radius) {
    return this.near('tufts', point, radius) !== null || this.near('flowers', point, radius) !== null;
  }

  pinwheelNear(point, radius) {
    return this.near('pinwheels', point, radius);
  }

  render(ctx, view, time, actors) {
    for (const patch of this.patches) {
      this.renderStones(ctx, view, patch);
      this.renderFlowers(ctx, view, patch);
      this.renderTufts(ctx, view, time, actors, patch);
      this.renderPinwheels(ctx, view, time, patch);
    }
  }

  renderStones(ctx, view, patch) {
    const { stones, palette } = patch.look;
    const visible = patch.stones.query(view, stones.maxSize + stones.shadow.y);
    if (!visible.length) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.globalAlpha = stones.shadow.opacity;
    ctx.fillStyle = palette.tealShadow;
    ctx.beginPath();
    for (const stone of visible) this.addPolygon(ctx, stone, stones.shadow.x, stones.shadow.y);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.stoneSide;
    ctx.strokeStyle = palette.stoneDeep;
    ctx.lineWidth = stones.outlineWidth;
    ctx.beginPath();
    for (const stone of visible) this.addPolygon(ctx, stone, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = stones.highlightOpacity;
    ctx.fillStyle = palette.stoneTop;
    ctx.beginPath();
    for (const stone of visible) {
      const x = stone.x - stone.radius * 0.2;
      const y = stone.y - stone.radius * 0.25;
      ctx.moveTo(x + stone.radius * 0.45, y);
      ctx.ellipse(x, y, stone.radius * 0.45, stone.radius * 0.28, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  addPolygon(ctx, stone, offsetX, offsetY) {
    stone.points.forEach((point, index) => {
      const x = stone.x + point.x + offsetX;
      const y = stone.y + point.y + offsetY;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }

  renderFlowers(ctx, view, patch) {
    const { flowers } = patch.look;
    const visible = patch.flowers.query(view, flowers.maxPetalRadius * 3);
    if (!visible.length) return;
    flowers.colors.forEach((color, colorIndex) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const flower of visible) {
        if (flower.color !== colorIndex) continue;
        for (const petal of flower.petals) {
          ctx.moveTo(petal.x + flower.radius, petal.y);
          ctx.arc(petal.x, petal.y, flower.radius, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    });
    ctx.fillStyle = flowers.centerColor;
    ctx.beginPath();
    for (const flower of visible) {
      ctx.moveTo(flower.x + flowers.centerRadius, flower.y);
      ctx.arc(flower.x, flower.y, flowers.centerRadius, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  renderTufts(ctx, view, time, actors, patch) {
    const { grass, palette } = patch.look;
    const tones = [palette.grassLight, palette.grassDark, palette.tealShadow];
    const { grass: share } = Smoothness.look;
    const visible = patch.tufts.query(view, grass.maxHeight).filter(({ rank }) => rank < share);
    if (!visible.length) return;
    const reach = grass.bend.reach;
    const nearby = actors.filter((actor) =>
      actor.x > view.left - actor.radius - reach && actor.x < view.right + actor.radius + reach
      && actor.y > view.top - actor.radius - reach && actor.y < view.bottom + actor.radius + reach);
    const toRadians = Math.PI / 180;
    const swayPhase = Math.PI * 2 * grass.swayFrequency * time;
    ctx.save();
    ctx.lineWidth = grass.lineWidth;
    ctx.lineCap = 'round';
    tones.forEach((tone, toneIndex) => {
      ctx.strokeStyle = tone;
      ctx.beginPath();
      for (const tuft of visible) {
        if (tuft.color !== toneIndex) continue;
        const bend = this.bendAmount(tuft, time, nearby);
        const angle = (grass.swayDegrees * Math.sin(swayPhase - tuft.phase) + grass.bend.degrees * bend * tuft.direction) * toRadians;
        for (const blade of tuft.blades) this.addBlade(ctx, tuft, blade, angle);
      }
      ctx.stroke();
    });
    ctx.restore();
  }

  addBlade(ctx, tuft, blade, angle) {
    const { bendCurve } = this.settings.grass;
    const tilt = blade.lean + angle;
    const baseX = tuft.x + blade.offset;
    const baseY = tuft.y;
    const middle = blade.height * 0.55;
    ctx.moveTo(baseX, baseY);
    ctx.quadraticCurveTo(
      baseX + Math.sin(tilt * bendCurve) * middle,
      baseY - Math.cos(tilt * bendCurve) * middle,
      baseX + Math.sin(tilt) * blade.height,
      baseY - Math.cos(tilt) * blade.height,
    );
  }

  bendAmount(tuft, time, actors) {
    const { reach, pressDuration, springDuration } = this.settings.grass.bend;
    const presser = this.presserOf(tuft, actors, reach);
    if (presser) {
      if (tuft.pressedAt === null) tuft.pressedAt = time - Math.max(0, tuft.amount) * pressDuration;
      tuft.releasedAt = null;
      tuft.direction = tuft.x >= presser.x ? 1 : -1;
      tuft.amount = Math.min(1, (time - tuft.pressedAt) / pressDuration);
      return tuft.amount;
    }
    if (tuft.pressedAt !== null) {
      tuft.pressedAt = null;
      tuft.releasedAt = time;
      tuft.from = tuft.amount;
    }
    if (tuft.releasedAt === null) return 0;
    const progress = (time - tuft.releasedAt) / springDuration;
    if (progress >= 1) {
      tuft.releasedAt = null;
      tuft.amount = 0;
      return 0;
    }
    tuft.amount = tuft.from * (1 - this.easeOutBack(progress));
    return tuft.amount;
  }

  presserOf(tuft, actors, reach) {
    for (const actor of actors) {
      const near = actor.radius + reach;
      const dx = tuft.x - actor.x;
      const dy = tuft.y - actor.y;
      if (dx < near && dx > -near && dy < near && dy > -near && Math.hypot(dx, dy) < near) return actor;
    }
    return null;
  }

  easeOutBack(t) {
    const overshoot = CONFIG.easing.backOvershoot;
    return 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
  }

  renderPinwheels(ctx, view, time, patch) {
    const { pinwheels } = this.settings;
    const visible = patch.pinwheels.query(view, pinwheels.radius);
    const spin = (pinwheels.degreesPerSecond * Math.PI / 180) * time;
    const step = (Math.PI * 2) / pinwheels.blades;
    ctx.save();
    ctx.lineWidth = pinwheels.outlineWidth;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = pinwheels.outline;
    for (const wheel of visible) {
      const base = wheel.phase + spin;
      for (let blade = 0; blade < pinwheels.blades; blade++) {
        const angle = base + blade * step;
        ctx.fillStyle = pinwheels.colors[blade % pinwheels.colors.length];
        ctx.beginPath();
        ctx.moveTo(wheel.x, wheel.y);
        ctx.lineTo(wheel.x + Math.cos(angle) * pinwheels.radius, wheel.y + Math.sin(angle) * pinwheels.radius);
        ctx.lineTo(wheel.x + Math.cos(angle + step * 0.8) * pinwheels.radius * 0.55, wheel.y + Math.sin(angle + step * 0.8) * pinwheels.radius * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = pinwheels.hubColor;
      ctx.beginPath();
      ctx.arc(wheel.x, wheel.y, pinwheels.hubRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
