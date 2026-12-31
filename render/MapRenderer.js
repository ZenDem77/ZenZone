import { CONFIG } from '../data/config.js';
import { Smoothness } from '../systems/Smoothness.js';
import { SeededRandom } from './SeededRandom.js';
import { GroundLayer } from './GroundLayer.js';
import { CliffRenderer } from './CliffRenderer.js';
import { BorderRenderer } from './BorderRenderer.js';
import { GrassField } from './GrassField.js';
import { CloudShadows } from './CloudShadows.js';
import { AmbientParticles } from './AmbientParticles.js';
import { AreaGrade } from './AreaGrade.js';
import { GroundLight } from './GroundLight.js';
import { WaterBody } from './WaterBody.js';
import { RiverRenderer } from './RiverRenderer.js';
import { WaterfallRenderer } from './WaterfallRenderer.js';
import { PropRenderer } from './PropRenderer.js';

export class MapRenderer {
  constructor(map, createCanvas = MapRenderer.createCanvas) {
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed);
    const { look, landscape } = map;
    const rocks = map.obstacles.filter((obstacle) => !obstacle.kind || obstacle.kind === 'falls');
    this.map = map;
    this.look = look;
    this.time = 0;
    this.edges = [];
    this.rivers = [];
    this.falls = [];
    this.props = null;
    this.parts = [
      () => { this.ground = new GroundLayer(map, random.fork(10), createCanvas, look); },
      () => { this.cliffs = new CliffRenderer(rocks, random.fork(20), createCanvas, map); },
      () => { this.border = new BorderRenderer(map, random.fork(30), look); },
      ...map.biomes.map((biome) => () => { this.edges.push({ biome, border: new BorderRenderer(map, random.fork(30), biome.look), grade: new AreaGrade(biome.id, createCanvas) }); }),
      () => { this.water = map.ponds.filter((pond) => !pond.flows).map((pond, index) => new WaterBody(pond, random.fork(80 + index), createCanvas, map.lookAt(pond).water)); },
      () => { this.grass = new GrassField(map, random.fork(40), look); },
      () => {
        this.clouds = new CloudShadows(map, random.fork(50), look);
        this.particles = new AmbientParticles(random.fork(60), look, createCanvas);
        this.grade = new AreaGrade(map.grade, createCanvas);
      },
    ];
    if (landscape) this.parts.push(() => {
      this.rivers = landscape.rivers.map((river, index) => new RiverRenderer(river, random.fork(120 + index), map));
      this.falls = landscape.falls.map((fall, index) => new WaterfallRenderer(fall, random.fork(140 + index), map.lookAt({ x: fall.baseX, y: fall.baseY })));
      this.props = new PropRenderer(landscape.props, map, createCanvas);
    });
  }

  get ready() {
    return this.parts.length === 0;
  }

  buildNext() {
    this.parts.shift()?.();
  }

  finish() {
    while (!this.ready) this.buildNext();
    return this;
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
    const { clouds, floating } = Smoothness.look;
    if (!this.isInside(view, 0)) this.renderSky(ctx, view);
    const edges = this.edges.filter(({ biome }) => biome.cover(view) !== 'none');
    this.renderBorder(ctx, view, edges, 'renderBackdrop');
    this.ground.render(ctx, view);
    this.rivers.forEach((river) => river.render(ctx, view, this.time));
    this.water.forEach((body) => body.render(ctx, view, this.time, actors));
    this.grass.render(ctx, view, this.time, actors);
    this.renderBorder(ctx, view, edges, 'renderWall');
    this.renderBorder(ctx, view, edges, 'renderTrees');
    this.cliffs.render(ctx, view);
    this.falls.forEach((fall) => fall.render(ctx, view, this.time));
    if (clouds) this.clouds.render(ctx, view, this.time);
    const center = { x: (view.left + view.right) / 2, y: (view.top + view.bottom) / 2 };
    const shares = edges.map(({ biome }) => biome.weight(center));
    const home = shares.reduce((share, weight) => share * (1 - weight), 1);
    if (floating) this.particles.render(ctx, view, this.time, home);
    this.grade.render(ctx, view, home);
    edges.forEach(({ grade }, index) => grade.render(ctx, view, shares[index]));
    actors.filter((actor) => actor.groundLight).forEach((actor) => GroundLight.render(ctx, actor.x, actor.y, actor.radius, actor.groundLight));
  }

  isInside(view, margin) {
    return view.left >= margin && view.top >= margin && view.right <= this.map.width - margin && view.bottom <= this.map.height - margin;
  }

  renderBorder(ctx, view, edges, layer) {
    if (this.isInside(view, CONFIG.mapVisuals.borderReach)) return;
    this.border[layer](ctx, view);
    edges.forEach(({ biome, border }) => biome.clip(ctx, () => border[layer](ctx, view)));
  }

  renderCanopy(ctx, camera, actors) {
    this.props?.render(ctx, camera.visibleBounds(), this.time, actors);
  }

  renderSky(ctx, view) {
    const { palette } = this.look;
    const gradient = ctx.createLinearGradient(0, view.top, 0, view.bottom);
    gradient.addColorStop(0, palette.skyTop);
    gradient.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  }
}
