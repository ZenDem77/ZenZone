import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../systems/SeededRandom.js';
import { GroundLayer } from './GroundLayer.js';
import { CliffRenderer } from './CliffRenderer.js';
import { BorderRenderer } from './BorderRenderer.js';
import { GrassField } from './GrassField.js';
import { CloudShadows } from './CloudShadows.js';
import { AmbientParticles } from './AmbientParticles.js';
import { WaterBody } from './WaterBody.js';

export class MapRenderer {
  constructor(map, createCanvas = MapRenderer.createCanvas) {
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed);
    this.ground = new GroundLayer(map, random.fork(10), createCanvas);
    this.cliffs = new CliffRenderer(map.obstacles, random.fork(20), createCanvas);
    this.border = new BorderRenderer(map, random.fork(30));
    this.water = map.ponds.map((pond, index) => new WaterBody(pond, random.fork(80 + index), createCanvas));
    this.grass = new GrassField(map, random.fork(40));
    this.clouds = new CloudShadows(map, random.fork(50));
    this.particles = new AmbientParticles(random.fork(60));
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
    this.particles.update(dt);
  }

  static createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width);
    canvas.height = Math.ceil(height);
    return canvas;
  }

  render(ctx, camera, actors) {
    const view = camera.visibleBounds();
    this.renderSky(ctx, view);
    this.border.renderBackdrop(ctx, view);
    this.ground.render(ctx, view);
    this.water.forEach((body) => body.render(ctx, view, this.time));
    this.grass.render(ctx, view, this.time, actors);
    this.border.renderWall(ctx, view);
    this.border.renderTrees(ctx, view);
    this.cliffs.render(ctx, view);
    this.clouds.render(ctx, view, this.time);
    this.particles.render(ctx, view, this.time);
    this.renderSunlight(ctx, view);
  }

  renderSky(ctx, view) {
    const { palette } = CONFIG.mapVisuals;
    const gradient = ctx.createLinearGradient(0, view.top, 0, view.bottom);
    gradient.addColorStop(0, palette.skyTop);
    gradient.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  }

  renderSunlight(ctx, view) {
    const { sunlight } = CONFIG.mapVisuals;
    const width = view.right - view.left;
    const height = view.bottom - view.top;
    const gradient = ctx.createLinearGradient(view.left, view.top, view.left + width * sunlight.reach, view.top + height * sunlight.reach);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${sunlight.opacity})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(view.left, view.top, width, height);
  }
}
