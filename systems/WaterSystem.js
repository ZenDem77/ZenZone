import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Pond } from '../world/Pond.js';
import { ShockwaveEffect } from '../effects/ShockwaveEffect.js';
import { WaterDroplet } from '../effects/WaterDroplet.js';

export class WaterSystem {
  constructor(map, areaConfig) {
    this.map = map;
    this.ponds = areaConfig.hasPonds ? this.createPonds(areaConfig) : [];
    this.states = new WeakMap();
    this.effects = [];
  }

  get settings() {
    return CONFIG.water;
  }

  createPonds(areaConfig) {
    const { pondCount, shape, placement, shoreWidth } = this.settings;
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(placement.seedSalt);
    const ponds = [];
    for (let attempt = 0; attempt < placement.tries && ponds.length < pondCount; attempt++) {
      const base = random.range(shape.minRadius, shape.maxRadius);
      const count = random.int(shape.minVertices, shape.maxVertices);
      const radii = Array.from({ length: count }, () => base * (1 + random.range(-shape.jitter, shape.jitter)));
      const rotation = random.next() * Math.PI * 2;
      const reach = base * (1 + shape.jitter) + shoreWidth + placement.edgeMargin;
      const x = random.range(reach, this.map.width - reach);
      const y = random.range(reach, this.map.height - reach);
      const pond = new Pond(x, y, radii, rotation, shoreWidth, shape.outlineSteps);
      if (this.fits(pond, ponds, areaConfig)) ponds.push(pond);
    }
    return ponds;
  }

  setPonds(specs) {
    const { shape, shoreWidth } = this.settings;
    this.ponds = specs.map((spec) => {
      const random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(spec.seed ?? 0);
      const count = random.int(shape.minVertices, shape.maxVertices);
      const radii = Array.from({ length: count }, () => spec.radius * (1 + random.range(-shape.jitter, shape.jitter)));
      return new Pond(spec.x, spec.y, radii, random.next() * Math.PI * 2, shoreWidth, shape.outlineSteps);
    });
    this.clear();
    return this.ponds;
  }

  fits(pond, ponds, areaConfig) {
    const { placement } = this.settings;
    const { extent } = pond;
    const awayFrom = (point, gap) => Math.hypot(point.x - pond.x, point.y - pond.y) - extent >= gap;
    if (pond.x - extent < placement.edgeMargin || pond.y - extent < placement.edgeMargin) return false;
    if (pond.x + extent > this.map.width - placement.edgeMargin || pond.y + extent > this.map.height - placement.edgeMargin) return false;
    if (!awayFrom(this.map.center, placement.spawnGap)) return false;
    if (areaConfig.bossEntrance && !awayFrom(areaConfig.bossEntrance, placement.entranceGap)) return false;
    if (ponds.some((other) => Math.hypot(other.x - pond.x, other.y - pond.y) - extent - other.extent < placement.pondGap)) return false;
    if (this.map.obstacles.some((rect) => this.rectDistance(rect, pond) - extent < placement.obstacleGap)) return false;
    return !this.cornerZones().some((zone) => this.rectDistance(zone, pond) < extent);
  }

  cornerZones() {
    const size = this.settings.placement.legendCornerZone;
    const { width, height } = this.map;
    return [
      { x: 0, y: 0, width: size, height: size },
      { x: width - size, y: 0, width: size, height: size },
      { x: 0, y: height - size, width: size, height: size },
      { x: width - size, y: height - size, width: size, height: size },
    ];
  }

  rectDistance(rect, point) {
    const closestX = Math.min(Math.max(point.x, rect.x), rect.x + rect.width);
    const closestY = Math.min(Math.max(point.y, rect.y), rect.y + rect.height);
    return Math.hypot(point.x - closestX, point.y - closestY);
  }

  pondAt(point) {
    return this.ponds.find((pond) => pond.contains(point)) ?? null;
  }

  inWater(entity) {
    return this.pondAt(entity) !== null;
  }

  state(entity) {
    let state = this.states.get(entity);
    if (!state) {
      const inside = this.inWater(entity);
      state = { inside, blend: inside ? 1 : 0, wakeTimer: this.settings.wake.interval };
      this.states.set(entity, state);
    }
    return state;
  }

  update(dt, entities) {
    const { easeTime, wake } = this.settings;
    for (const entity of entities) {
      if (!entity.alive) continue;
      const state = this.state(entity);
      const inside = this.inWater(entity);
      if (inside && !state.inside) {
        this.splash(entity);
        state.wakeTimer = wake.interval;
      }
      if (inside) {
        state.wakeTimer -= dt;
        if (state.wakeTimer <= 0) {
          state.wakeTimer += wake.interval;
          this.effects.push(new ShockwaveEffect(entity.x, entity.y, wake.color, wake.ring));
        }
      }
      state.inside = inside;
      const step = dt / easeTime;
      state.blend = inside ? Math.min(1, state.blend + step) : Math.max(0, state.blend - step);
    }
  }

  speedMultiplier(entity) {
    const blend = this.states.get(entity)?.blend ?? 0;
    return 1 - blend * (1 - this.settings.waterSpeedMultiplier);
  }

  dashMultiplier(entity) {
    return this.inWater(entity) ? this.settings.waterDashMultiplier : 1;
  }

  lungeMultiplier(entity) {
    return this.inWater(entity) ? this.settings.waterSpeedMultiplier : 1;
  }

  splash(entity) {
    const { splash } = this.settings;
    this.effects.push(new ShockwaveEffect(entity.x, entity.y, splash.color, splash.ring));
    const { count } = splash.droplets;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      this.effects.push(new WaterDroplet(entity.x, entity.y, angle, splash.droplets));
    }
  }

  updateEffects(realDt) {
    this.effects.forEach((effect) => effect.update(realDt));
    this.effects = this.effects.filter((effect) => effect.alive);
  }

  clear() {
    this.effects = [];
    this.states = new WeakMap();
  }

  render(ctx) {
    this.effects.forEach((effect) => effect.render(ctx));
  }
}
