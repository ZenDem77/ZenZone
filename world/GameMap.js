import { CONFIG } from '../data/config.js';
import { RectIndex } from './RectIndex.js';
import { MapLook } from '../render/MapLook.js';
import { MapImage } from '../render/MapImage.js';
import { MapRenderer } from '../render/MapRenderer.js';

export class GameMap {
  constructor({ width, height, obstacles, grade = 'meadow', landscape = null }) {
    this.landscape = landscape;
    this.look = MapLook.create(grade);
    this.grade = grade;
    this.biomes = landscape?.biomes ?? [];
    this.sanctuaries = (landscape?.settlements ?? []).map(({ zone }) => zone);
    this.width = width;
    this.height = height;
    this.obstacles = obstacles;
    this.indexed = null;
    this.index = null;
    this.ponds = [];
    this.shunned = [];
    this.renderer = null;
    this.mapImage = null;
  }

  biomeAt(point) {
    return this.biomes.find((biome) => biome.contains(point)) ?? null;
  }

  lookAt(point) {
    return this.biomeAt(point)?.look ?? this.look;
  }

  get center() {
    return { x: this.width / 2, y: this.height / 2 };
  }

  inset({ x, y }, { side, top, bottom }) {
    return { x: Math.min(Math.max(x, side), this.width - side), y: Math.min(Math.max(y, top), this.height - bottom) };
  }

  edgeDistance({ x, y }, angle, radius = 0) {
    const along = (value, size, step) => (step > 0 ? (size - radius - value) / step : step < 0 ? (radius - value) / step : Infinity);
    return Math.max(0, Math.min(along(x, this.width, Math.cos(angle)), along(y, this.height, Math.sin(angle))));
  }

  obstaclesNear({ x, y, radius }) {
    const { cell, reach } = CONFIG.obstacleIndex;
    if (!(radius < reach)) return this.obstacles;
    if (this.indexed !== this.obstacles) {
      this.indexed = this.obstacles;
      this.index = new RectIndex(this.obstacles, cell, reach);
    }
    return this.index.near({ x, y });
  }

  pushOutOfObstacles(entity) {
    const { x, y } = entity;
    const slack = CONFIG.obstacleIndex.reach - entity.radius;
    for (const obstacle of this.obstaclesNear(entity)) {
      this.pushOutOfRect(entity, obstacle);
      if (Math.hypot(entity.x - x, entity.y - y) < slack) continue;
      Object.assign(entity, { x, y });
      this.obstacles.forEach((rect) => this.pushOutOfRect(entity, rect));
      return;
    }
  }

  resolveCircle(entity) {
    this.pushOutOfObstacles(entity);
    if (entity.outsider) this.sanctuaries.forEach((zone) => this.pushOutOfRect(entity, zone));
    entity.x = Math.min(Math.max(entity.x, entity.radius), this.width - entity.radius);
    entity.y = Math.min(Math.max(entity.y, entity.radius), this.height - entity.radius);
  }

  get forOutsiders() {
    return Object.create(this, { obstacles: { value: [...this.obstacles, ...this.sanctuaries, ...this.shunned] } });
  }

  blocksCircle(circle) {
    const outside = circle.x < 0 || circle.y < 0 || circle.x > this.width || circle.y > this.height;
    return outside || this.obstaclesNear(circle).some((rect) => {
      const closestX = Math.min(Math.max(circle.x, rect.x), rect.x + rect.width);
      const closestY = Math.min(Math.max(circle.y, rect.y), rect.y + rect.height);
      return Math.hypot(circle.x - closestX, circle.y - closestY) < circle.radius;
    });
  }

  blocksEntity(circle) {
    const { x, y, radius } = circle;
    const outside = x < radius || y < radius || x > this.width - radius || y > this.height - radius;
    return outside || this.blocksCircle(circle);
  }

  pushOutOfRect(entity, rect) {
    const { x, y, radius } = entity;
    if (x + radius <= rect.x || y + radius <= rect.y || x - radius >= rect.x + rect.width || y - radius >= rect.y + rect.height) return;
    const closestX = Math.min(Math.max(entity.x, rect.x), rect.x + rect.width);
    const closestY = Math.min(Math.max(entity.y, rect.y), rect.y + rect.height);
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distance = Math.hypot(dx, dy);
    if (distance >= entity.radius) return;

    if (distance > 0) {
      const push = entity.radius - distance;
      entity.x += (dx / distance) * push;
      entity.y += (dy / distance) * push;
      return;
    }

    const exits = [
      { axis: 'x', value: rect.x - entity.radius, cost: entity.x - rect.x },
      { axis: 'x', value: rect.x + rect.width + entity.radius, cost: rect.x + rect.width - entity.x },
      { axis: 'y', value: rect.y - entity.radius, cost: entity.y - rect.y },
      { axis: 'y', value: rect.y + rect.height + entity.radius, cost: rect.y + rect.height - entity.y },
    ];
    const nearest = exits.reduce((best, exit) => (exit.cost < best.cost ? exit : best));
    entity[nearest.axis] = nearest.value;
  }

  get visuals() {
    this.renderer ??= new MapRenderer(this);
    return this.renderer.finish();
  }

  get isBuilt() {
    return Boolean(this.renderer?.ready);
  }

  get image() {
    this.mapImage ??= new MapImage(this, MapRenderer.createCanvas);
    return this.mapImage;
  }

  buildSteps() {
    if (this.isBuilt) return [];
    this.renderer ??= new MapRenderer(this);
    return this.renderer.parts.map(() => () => this.renderer.buildNext());
  }

  update(dt) {
    this.visuals.update(dt);
  }

  render(ctx, camera, actors = []) {
    this.visuals.render(ctx, camera, actors);
  }

  renderCanopy(ctx, camera, actors = []) {
    this.visuals.renderCanopy(ctx, camera, actors);
  }
}
