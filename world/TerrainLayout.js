import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../render/SeededRandom.js';

export class TerrainLayout {
  static obstacles(area, landscape = null) {
    if (area.obstacles) return area.obstacles;
    const { minSize, maxSize, tries } = CONFIG.terrain;
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(area.terrain.seed);
    const placed = [];
    for (let attempt = 0; attempt < tries && placed.length < area.terrain.count; attempt++) {
      const width = random.int(minSize, maxSize);
      const height = random.int(minSize, maxSize);
      const rect = { x: random.int(0, area.width - width), y: random.int(0, area.height - height), width, height };
      if (TerrainLayout.fits(rect, placed, area) && TerrainLayout.isClear(rect, landscape)) placed.push(rect);
    }
    if (!landscape) return placed;
    const { moonglass } = landscape;
    const kept = moonglass ? placed.filter((rect) => TerrainLayout.distance(rect, moonglass) >= moonglass.clear) : placed;
    return [...kept, ...landscape.solids];
  }

  static fits(rect, placed, area) {
    const { edgeGap, startGap, entranceGap, cornerGap, rockGap } = CONFIG.terrain;
    const right = area.width - rect.x - rect.width;
    const bottom = area.height - rect.y - rect.height;
    if (Math.min(rect.x, rect.y, right, bottom) < edgeGap) return false;
    if (Math.hypot(Math.min(rect.x, right), Math.min(rect.y, bottom)) < cornerGap) return false;
    if (TerrainLayout.distance(rect, { x: area.width / 2, y: area.height / 2 }) < startGap) return false;
    if (TerrainLayout.distance(rect, area.bossEntrance) < entranceGap) return false;
    return placed.every((other) => {
      const gapX = Math.max(other.x - rect.x - rect.width, rect.x - other.x - other.width, 0);
      const gapY = Math.max(other.y - rect.y - rect.height, rect.y - other.y - other.height, 0);
      return Math.hypot(gapX, gapY) >= rockGap;
    });
  }

  static isClear(rect, landscape) {
    if (!landscape) return true;
    const { probe } = CONFIG.terrain;
    for (let x = rect.x; x < rect.x + rect.width + probe; x += probe) {
      for (let y = rect.y; y < rect.y + rect.height + probe; y += probe) {
        if (!landscape.isFree({ x, y }, probe)) return false;
      }
    }
    return !landscape.trees.some((tree) => TerrainLayout.distance(rect, tree) < probe);
  }

  static distance(rect, point) {
    const dx = Math.max(rect.x - point.x, 0, point.x - rect.x - rect.width);
    const dy = Math.max(rect.y - point.y, 0, point.y - rect.y - rect.height);
    return Math.hypot(dx, dy);
  }
}
