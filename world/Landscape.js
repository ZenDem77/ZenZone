import { CONFIG } from '../data/config.js';
import { CAMP_TYPES } from '../data/camps.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Biome } from './Biome.js';
import { ArenaRoster } from '../systems/ArenaRoster.js';
import { MoonglassPlace } from './MoonglassPlace.js';
import { River } from './River.js';
import { Settlement } from './Settlement.js';
import { SETTLEMENT_RULES } from '../data/settlements.js';

export class Landscape {
  constructor(area) {
    const spec = area.landscape;
    this.area = area;
    this.random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(spec.seed);
    this.paths = spec.paths;
    this.lakes = spec.lakes;
    this.camps = spec.camps;
    this.waypoints = spec.waypoints;
    this.plannedWaypoints = spec.waypoints;
    this.settlements = (spec.settlements ?? []).map((settlement) => new Settlement(settlement));
    this.regions = spec.regions;
    this.wildlife = spec.wildlife;
    this.weather = spec.weather ?? null;
    this.biomes = (spec.biomes ?? []).map((biome) => new Biome(biome));
    this.rivers = spec.rivers.map((river) => new River(river, this.settings.river, CONFIG.water.shoreWidth));
    this.falls = spec.falls.map((fall) => ({ ...fall, kind: 'falls', baseX: fall.x + fall.width / 2, baseY: fall.y + fall.height }));
    this.placeCrossings(spec.crossings);
    this.ruins = spec.ruins.map((ruin) => this.createRuin(ruin));
    this.props = [...this.campProps(), ...this.ruins.flatMap((ruin) => ruin.pillars), ...this.waypointProps(), ...this.settlementProps()];
    this.trees = this.createTrees(spec.trees);
    this.moonglass = spec.moonglass ? new MoonglassPlace(spec.moonglass) : null;
    if (this.moonglass) this.openClearing();
    this.props.push(...this.trees);
  }

  openClearing() {
    const { waypoint } = this.moonglass;
    this.trees = this.trees.filter((tree) => !this.moonglass.contains(tree));
    this.waypoints = [...this.waypoints, waypoint];
    this.props.push(this.prop('waypoint', waypoint.x, waypoint.y, { id: waypoint.id }));
    const bosses = ArenaRoster.shown();
    this.moonglass.stoneSpots(bosses.length).forEach(({ x, y }, index) => {
      const { id, sign, color } = bosses[index];
      this.props.push(this.prop('moonstone', x, y, { boss: id, sign, color, variant: [sign, color, '000'] }));
    });
  }

  get settings() {
    return CONFIG.landscape;
  }

  get solids() {
    return [...this.falls, ...this.props.map((prop) => prop.base)];
  }

  placeCrossings(crossings) {
    for (const crossing of crossings) {
      const distance = (river) => {
        const at = river.nearest(crossing);
        return Math.hypot(at.x - crossing.x, at.y - crossing.y);
      };
      this.rivers.reduce((best, river) => (distance(river) < distance(best) ? river : best)).addCrossing(crossing);
    }
  }

  prop(kind, x, y, extra = {}) {
    const { width, height } = this.settings.props[kind];
    return { kind, x, y, base: { kind, x: x - width / 2, y: y - height, width, height }, ...extra };
  }

  campProps() {
    return this.camps.flatMap((camp) => CAMP_TYPES[camp.type].props.map(({ kind, x, y }) => this.prop(kind, camp.x + x, camp.y + y, { variant: 0 })));
  }

  waypointProps() {
    return this.waypoints.map((waypoint) => this.prop('waypoint', waypoint.x, waypoint.y, { id: waypoint.id }));
  }

  settlementProps() {
    return this.settlements.flatMap((settlement) => settlement.propSpecs().map(({ kind, x, y, ...extra }) => this.prop(kind, x, y, extra)));
  }

  createRuin({ x, y, radius, seed }) {
    const random = this.random.fork(seed);
    const { pillars, tiles } = this.settings.ruins;
    const count = random.int(pillars.min, pillars.max);
    const turn = random.next() * Math.PI * 2;
    return {
      x,
      y,
      radius,
      pillars: Array.from({ length: count }, (_, index) => {
        const angle = turn + (index / count) * Math.PI * 2;
        const distance = radius * random.range(0.72, 0.95);
        return this.prop('pillar', x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, { variant: random.int(0, 2) });
      }),
      tiles: Array.from({ length: tiles.count }, () => {
        const angle = random.next() * Math.PI * 2;
        const distance = Math.sqrt(random.next()) * radius;
        return { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, size: random.range(tiles.minSize, tiles.maxSize), angle: random.range(-0.2, 0.2) };
      }),
    };
  }

  createTrees({ count, groves, kinds }) {
    const random = this.random.fork(7);
    const { spread, gap, edge, tries } = this.settings.trees;
    const { width, height } = this.area;
    const centers = Array.from({ length: groves }, () => ({ x: random.range(edge, width - edge), y: random.range(edge, height - edge), kind: random.pick(kinds) }));
    const trees = [];
    for (let attempt = 0; attempt < count * tries && trees.length < count; attempt++) {
      const grove = random.pick(centers);
      const angle = random.next() * Math.PI * 2;
      const distance = Math.sqrt(random.next()) * spread;
      const point = { x: grove.x + Math.cos(angle) * distance, y: grove.y + Math.sin(angle) * distance };
      if (Math.min(point.x, point.y, width - point.x, height - point.y) < edge / 2) continue;
      if (trees.some((tree) => Math.hypot(tree.x - point.x, tree.y - point.y) < gap) || !this.isFree(point, gap / 2)) continue;
      trees.push(this.prop('tree', point.x, point.y, { species: this.speciesAt(point, grove.kind, trees.length), variant: random.int(0, 2), phase: random.next() * Math.PI * 2 }));
    }
    return trees;
  }

  speciesAt(point, native, index) {
    const kinds = this.biomes.find((biome) => biome.contains(point))?.settings.trees;
    return kinds ? kinds[index % kinds.length] : native;
  }

  isFree(point, margin) {
    const { clear } = this.settings;
    const { area } = this;
    const near = (target, reach) => Math.hypot(target.x - point.x, target.y - point.y) < reach + margin;
    if (near({ x: area.width / 2, y: area.height / 2 }, clear.start) || near(area.bossEntrance, clear.entrance)) return false;
    if (this.settlements.some((settlement) => settlement.contains(point, margin + SETTLEMENT_RULES.treeMargin))) return false;
    if (this.camps.some((camp) => near(camp, clear.camp)) || this.plannedWaypoints.some((waypoint) => near(waypoint, clear.waypoint))) return false;
    if (this.ruins?.some((ruin) => near(ruin, ruin.radius)) || this.lakes.some((lake) => near(lake, lake.radius * clear.lakeScale))) return false;
    if (this.rivers.some((river) => river.bankDistance(point) < Math.min(margin + clear.river, this.settings.river.indexPad))) return false;
    if (this.falls.some((fall) => point.x > fall.x - margin - clear.falls && point.x < fall.x + fall.width + margin + clear.falls && point.y > fall.y - margin - clear.falls && point.y < fall.y + fall.height + margin + clear.falls)) return false;
    return this.pathDistance(point) >= margin + clear.path;
  }

  isFreeDisc({ x, y }, radius) {
    const { probes } = this.settings.clear;
    if (this.trees.some((tree) => Math.hypot(tree.x - x, tree.y - y) < radius + this.settings.trees.gap / 2)) return false;
    return Array.from({ length: probes }, (_, index) => (index / probes) * Math.PI * 2)
      .every((angle) => this.isFree({ x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius }, this.settings.clear.disc)) && this.isFree({ x, y }, this.settings.clear.disc);
  }

  growsAt(point) {
    const { earth, path } = this.settings;
    if (this.camps.some((camp) => Math.hypot(camp.x - point.x, camp.y - point.y) < earth.radius * earth.bare)) return false;
    if (this.settlements.some((settlement) => settlement.contains(point)) || this.moonglass?.isBare(point)) return false;
    return this.pathDistance(point) > path.width / 2 + path.edge;
  }

  pathDistance(point) {
    let best = Infinity;
    for (const path of this.paths) {
      for (let index = 1; index < path.length; index++) {
        const [ax, ay] = path[index - 1];
        const [bx, by] = path[index];
        const t = Math.min(1, Math.max(0, ((point.x - ax) * (bx - ax) + (point.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        best = Math.min(best, Math.hypot(point.x - ax - (bx - ax) * t, point.y - ay - (by - ay) * t));
      }
    }
    return best;
  }
}
