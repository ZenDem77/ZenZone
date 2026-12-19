import { CONFIG } from '../data/config.js';
import { SeededRandom } from './SeededRandom.js';
import { Pond } from '../world/Pond.js';

export class WaterSystem {
  constructor(map, areaConfig) {
    this.map = map;
    this.ponds = areaConfig.hasPonds ? this.createPonds(areaConfig) : [];
    this.states = new WeakMap();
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

  update(dt, entities, events) {
    const { easeTime, wake } = this.settings;
    for (const entity of entities) {
      if (!entity.alive) continue;
      const state = this.state(entity);
      const inside = this.inWater(entity);
      if (inside && !state.inside) {
        events.emit('splash', { x: entity.x, y: entity.y });
        state.wakeTimer = wake.interval;
      }
      if (inside) {
        state.wakeTimer -= dt;
        if (state.wakeTimer <= 0) {
          state.wakeTimer += wake.interval;
          events.emit('wake', { x: entity.x, y: entity.y });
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

  clear() {
    this.states = new WeakMap();
  }
}
