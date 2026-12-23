import { DUNGEON_RANKS, DUNGEON_ROOM, DUNGEON_RULES, DUNGEON_THEMES, ENEMY_COSTS, ROOM_POOL, ROOM_TYPES, STORY_GATE } from '../data/dungeons.js';
import { DUNGEON_TIERS, ENEMY_TIERS } from '../data/enemies.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { DungeonMap } from './DungeonMap.js';

export class DungeonPlan {
  constructor(gate) {
    this.gate = gate;
    this.rank = DUNGEON_RANKS[gate.rank];
    this.random = new SeededRandom(gate.seed);
    this.floors = this.createFloors();
  }

  static isBossRoom(type) {
    return type === 'boss' || type === 'echo';
  }

  themeAt(floor) {
    return this.gate.story ? STORY_GATE.themes[floor] : this.gate.theme;
  }

  createFloors() {
    if (this.gate.story) return [...STORY_GATE.floors, ['boss']];
    const { rooms } = this.rank;
    const floors = Array.from({ length: rooms }, (_, index) => {
      if (index === 0) return ['fight'];
      if (index === rooms - 1) return ['rest', 'elite'];
      if (index === Math.floor(rooms / 2)) return ['elite'];
      const random = this.random.fork(index);
      const first = random.pick(ROOM_POOL);
      return [first, random.pick(ROOM_POOL.filter((type) => type !== first))];
    });
    return [...floors, ['boss']];
  }

  get bossFloor() {
    return this.rank.rooms;
  }

  typeAt(floor, pick) {
    return this.floors[floor][Math.min(pick, this.floors[floor].length - 1)];
  }

  nextOptions(floor) {
    return this.floors[floor + 1] ?? [];
  }

  room(floor, pick) {
    const type = this.typeAt(floor, pick);
    const random = this.random.fork(100 + floor * 10 + pick);
    const theme = this.themeAt(floor);
    const layout = DungeonPlan.isBossRoom(type) ? DUNGEON_THEMES[theme].arena : random.pick(ROOM_TYPES[type].layouts);
    const kinds = this.kindsFor(type, random, theme);
    const map = new DungeonMap({ theme, layout, seed: random.int(1, 1e6) });
    return { type, map, enemies: this.place(kinds, type, map, random) };
  }

  kindsFor(type, random, theme) {
    const { budget } = this.rank;
    if (type === 'fight') return this.spend(budget, random);
    if (type === 'elite') return ['legend', ...this.spend(budget * DUNGEON_RULES.eliteBudgetShare, random)];
    if (type === 'captive') return this.spend(budget * DUNGEON_RULES.captiveBudgetShare, random);
    return DungeonPlan.isBossRoom(type) ? [DUNGEON_THEMES[theme].boss] : [];
  }

  spend(budget, random) {
    const kinds = [];
    let left = budget;
    for (;;) {
      const options = Object.entries(ENEMY_COSTS).filter(([id, { cost, ranks, limit = Infinity }]) => (
        cost <= left && ranks.includes(this.gate.rank) && kinds.filter((kind) => kind === id).length < limit
      ));
      if (options.length === 0) return kinds;
      const total = options.reduce((sum, [, { weight }]) => sum + weight, 0);
      let roll = random.next() * total;
      const [id, { cost }] = options.find(([, { weight }]) => (roll -= weight) < 0) ?? options[0];
      kinds.push(id);
      left -= cost;
    }
  }

  place(kinds, type, map, random) {
    const { fromBottom, wall, gap, tries } = DUNGEON_RULES.spawnClear;
    const placed = [];
    for (const kind of kinds) {
      const { radius } = DUNGEON_TIERS[kind] ?? ENEMY_TIERS[kind];
      let spot = { ...DUNGEON_ROOM.bossSpawn };
      for (let attempt = 0; attempt < tries && !DungeonPlan.isBossRoom(type); attempt++) {
        spot = { x: random.range(wall + radius, map.width - wall - radius), y: random.range(wall + radius, map.height - fromBottom) };
        const { prize } = DUNGEON_ROOM;
        const crowded = placed.some((other) => Math.hypot(other.x - spot.x, other.y - spot.y) < other.radius + radius + gap);
        const onPrize = type === 'captive' && Math.hypot(prize.x - spot.x, prize.y - spot.y) < radius + DUNGEON_RULES.touch + gap;
        if (!crowded && !onPrize && !map.blocksCircle({ ...spot, radius: radius + gap })) break;
      }
      placed.push({ kind, radius, x: spot.x, y: spot.y });
    }
    return placed;
  }
}
