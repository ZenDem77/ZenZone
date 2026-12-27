import { CONFIG } from '../../data/config.js';
import { FLAT } from '../../data/worldEnd/flat.js';
import { MapImage } from '../../render/MapImage.js';
import { MapRenderer } from '../../render/MapRenderer.js';
import { WaterSystem } from '../../systems/WaterSystem.js';
import { Camera } from '../../world/Camera.js';
import { GameMap } from '../../world/GameMap.js';
import { Landscape } from '../../world/Landscape.js';
import { TerrainLayout } from '../../world/TerrainLayout.js';

export class WorldMaps {
  static layOut(area) {
    const landscape = area.landscape ? new Landscape(area) : null;
    const settings = { ...area, landscape, obstacles: TerrainLayout.obstacles(area, landscape) };
    const map = new GameMap(settings);
    map.ponds = new WaterSystem(map, settings).ponds;
    return map;
  }

  static paintGround(map, { x, y }) {
    const { width, height } = CONFIG.bossRoom;
    const camera = new Camera(width, height);
    camera.x = x;
    camera.y = y;
    map.buildSteps().forEach((build) => build());
    const canvas = MapRenderer.createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    camera.apply(ctx);
    map.render(ctx, camera, []);
    return canvas;
  }

  static paintArea(map) {
    const { width, height } = FLAT.painting;
    const whole = new MapImage(map, MapRenderer.createCanvas).canvas;
    const { scale, pad: margin } = CONFIG.worldMap.image;
    const pad = margin * scale;
    const canvas = MapRenderer.createCanvas(width, height);
    canvas.getContext('2d').drawImage(whole, pad, pad, whole.width - pad * 2, whole.height - pad * 2, 0, 0, width, height);
    return canvas;
  }
}
