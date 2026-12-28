import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Pond } from '../world/Pond.js';
import { WadeRenderer } from '../render/WadeRenderer.js';
import { WaterInteraction } from './WaterInteraction.js';

export class WaterSystem {
  constructor(map, areaConfig) {
    this.map = map;
    this.ponds = areaConfig.hasPonds ? this.createPonds(areaConfig, this.createLakes()) : [];
    this.ponds.filter(({ grows }) => grows).forEach((lake) => lake.widen(lake.grows));
    this.states = new WeakMap();
    this.interaction = new WaterInteraction(this);
    this.time = 0;
  }

  get settings() {
    return CONFIG.water;
  }

  createLakes() {
    const { landscape } = this.map;
    if (!landscape) return [];
    const { rivers } = landscape;
    const lakes = landscape.lakes.map((spec) => Object.assign(this.pondFrom(spec), { baked: true, lair: spec.lair ?? null, grows: spec.grows ?? null }));
    lakes.forEach((lake) => lake.openToward(rivers, CONFIG.landscape.river.foam.inset));
    rivers.forEach((river) => river.samples.forEach((sample) => { sample.merged = lakes.some((lake) => lake.contains(sample)); }));
    return [...lakes, ...rivers];
  }

  pondFrom(spec) {
    const { shape, shoreWidth } = this.settings;
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(spec.seed ?? 0);
    const count = random.int(shape.minVertices, shape.maxVertices);
    const radii = Array.from({ length: count }, () => spec.radius * (1 + random.range(-shape.jitter, shape.jitter)));
    return new Pond(spec.x, spec.y, radii, random.next() * Math.PI * 2, shoreWidth, shape.outlineSteps);
  }

  createPonds(areaConfig, water) {
    const { shape, placement, shoreWidth } = this.settings;
    const pondCount = areaConfig.pondCount ?? this.settings.pondCount;
    const tries = placement.tries * (pondCount / this.settings.pondCount);
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(placement.seedSalt);
    const ponds = [];
    for (let attempt = 0; attempt < tries && ponds.length < pondCount; attempt++) {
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
    return [...water, ...ponds];
  }

  setPonds(specs) {
    this.ponds = specs.map((spec) => this.pondFrom(spec));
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
    if (this.map.landscape && !this.map.landscape.isFreeDisc(pond, extent)) return false;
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

  crossingAt(point) {
    for (const pond of this.ponds) {
      const crossing = pond.flows && pond.bankDistance(point) < pond.shoreWidth ? pond.crossingAt(point) : null;
      if (crossing) return crossing;
    }
    return null;
  }

  inWater(entity) {
    return this.pondAt(entity) !== null;
  }

  state(entity) {
    let state = this.states.get(entity);
    if (!state) {
      const inside = this.inWater(entity);
      state = { inside, blend: inside ? 1 : 0, wet: 0, wake: 0, idle: 0, marked: 0, moved: 0, speed: 0, angle: 0, last: null, rushing: false };
      this.states.set(entity, state);
    }
    return state;
  }

  update(dt, entities, world = null) {
    if (this.ponds.length === 0) return;
    const { interaction } = this;
    for (const entity of entities) {
      if (!entity.alive) continue;
      const state = this.state(entity);
      const inside = this.inWater(entity);
      interaction.track(entity, state, dt);
      if (inside && !state.inside) interaction.enter(entity, state, world);
      if (!inside && state.inside) interaction.leave(entity, state, world);
      if (inside) interaction.wade(entity, state, dt, world);
      else if (state.wet > 0) interaction.drip(entity, state, dt);
      state.inside = inside;
      const step = dt / this.settings.easeTime;
      state.blend = inside ? Math.min(1, state.blend + step) : Math.max(0, state.blend - step);
    }
    world?.projectiles.forEach((projectile) => interaction.skim(projectile, dt));
  }

  splash(kind, point, world, radius) {
    return this.interaction.splash(kind, point, world, radius);
  }

  wading(entity) {
    const state = this.states.get(entity);
    if (!state?.inside) return 0;
    return Math.min(1, state.speed / this.settings.interaction.wadeFullSpeed);
  }

  speedMultiplier(entity) {
    const blend = this.states.get(entity)?.blend ?? 0;
    return this.eased(entity, 1 - blend * (1 - this.settings.waterSpeedMultiplier));
  }

  dashMultiplier(entity) {
    return this.inWater(entity) ? this.eased(entity, this.settings.waterDashMultiplier) : 1;
  }

  eased(entity, multiplier) {
    return multiplier + (1 - multiplier) * (entity.title?.waterEase() ?? 0);
  }

  lungeMultiplier(entity) {
    return !entity.swims && this.inWater(entity) ? this.settings.waterSpeedMultiplier : 1;
  }

  updateEffects(realDt, world = null) {
    this.time += realDt;
    this.interaction.updateEffects(realDt);
    if (world && this.ponds.length > 0) this.interaction.updateAmbient(realDt, world);
  }

  clear() {
    this.interaction.clear();
    this.states = new WeakMap();
  }

  render(ctx, entities) {
    this.interaction.renderMarks(ctx);
    this.interaction.renderSurface(ctx);
    for (const entity of entities) this.renderWade(ctx, entity, WadeRenderer.renderUnder);
  }

  renderOver(ctx, entity) {
    this.renderWade(ctx, entity, WadeRenderer.renderOver);
  }

  renderSpray(ctx) {
    this.interaction.renderSpray(ctx);
  }

  renderWade(ctx, entity, draw) {
    const blend = entity.alive ? this.states.get(entity)?.blend ?? 0 : 0;
    if (blend > 0) draw(ctx, entity, blend, this.time);
  }
}
