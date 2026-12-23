import { DUNGEON_ROOM, DUNGEON_THEMES } from '../data/dungeons.js';
import { DungeonRenderer } from '../render/DungeonRenderer.js';
import { GameMap } from './GameMap.js';

export class DungeonMap extends GameMap {
  constructor({ theme, layout, seed }) {
    const { width, height, grade, layouts } = DUNGEON_ROOM;
    super({ width, height, grade, obstacles: layouts[layout].map(([x, y, w, h]) => ({ x, y, width: w, height: h })) });
    this.theme = DUNGEON_THEMES[theme];
    this.stonework = this.obstacles;
    this.seed = seed;
  }

  get visuals() {
    this.renderer ??= new DungeonRenderer(this);
    return this.renderer;
  }

  get isBuilt() {
    return true;
  }

  buildSteps() {
    return [() => this.visuals.bake()];
  }
}
