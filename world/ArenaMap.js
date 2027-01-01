import { ARENA_FLOOR } from '../data/arena.js';
import { OldStar } from '../render/arena/OldStar.js';
import { StonePalm } from '../render/arena/StonePalm.js';
import { MirrorFloor } from '../render/MirrorFloor.js';
import { GameMap } from './GameMap.js';

const PLACES = { mirror: MirrorFloor, stonePalm: StonePalm, oldStar: OldStar };

export class ArenaMap extends GameMap {
  constructor() {
    super({ width: ARENA_FLOOR.size, height: ARENA_FLOOR.size, grade: 'arena', obstacles: [] });
    this.floor = ARENA_FLOOR.floor;
    this.place = 'mirror';
    this.renderers = {};
  }

  get visuals() {
    this.renderers[this.place] ??= new PLACES[this.place](this);
    return this.renderers[this.place];
  }

  dress({ place = 'mirror', floor }) {
    this.place = place;
    this.visuals.look = floor;
  }

  get isBuilt() {
    return true;
  }

  buildSteps() {
    return [];
  }

  reach({ x, y }) {
    return Math.hypot(x - this.center.x, y - this.center.y);
  }

  hold(point, reach) {
    const { center } = this;
    const away = this.reach(point);
    if (away <= reach) return { x: point.x, y: point.y };
    return { x: center.x + ((point.x - center.x) / away) * reach, y: center.y + ((point.y - center.y) / away) * reach };
  }

  inset(point, { side }) {
    return this.hold(point, this.floor - side);
  }

  resolveCircle(entity) {
    super.resolveCircle(entity);
    Object.assign(entity, this.hold(entity, this.floor - entity.radius));
  }

  blocksCircle(circle) {
    return this.reach(circle) > this.floor || super.blocksCircle(circle);
  }

  blocksEntity(circle) {
    return this.reach(circle) > this.floor - circle.radius + 0.01 || super.blocksEntity(circle);
  }

  edgeDistance(point, angle, radius = 0) {
    const x = point.x - this.center.x;
    const y = point.y - this.center.y;
    const along = x * Math.cos(angle) + y * Math.sin(angle);
    const inside = (this.floor - radius) ** 2 - (x * x + y * y - along * along);
    return inside <= 0 ? 0 : Math.max(0, Math.sqrt(inside) - along);
  }
}
