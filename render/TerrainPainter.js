import { CONFIG } from '../data/config.js';
import { CAMP_TYPES } from '../data/camps.js';
import { SETTLEMENT_STYLES } from '../data/settlements.js';
import { DecorPainter } from './DecorPainter.js';
import { LakeArt } from './kiyo/LakeArt.js';

export class TerrainPainter {
  constructor(map, look) {
    this.map = map;
    this.look = look;
  }

  get settings() {
    return CONFIG.landscape;
  }

  get bodies() {
    return this.map.ponds.filter((pond) => pond.flows || pond.baked);
  }

  paint(ctx) {
    const { landscape } = this.map;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.paintPaths(ctx, landscape.paths);
    landscape.camps.forEach((camp) => this.paintEarth(ctx, camp));
    landscape.ruins.forEach((ruin) => this.paintTiles(ctx, ruin));
    landscape.settlements.forEach((settlement) => this.paintPavement(ctx, settlement));
    this.paintWater(ctx);
    this.bodies.filter(({ lair }) => lair).forEach((lake) => LakeArt.paint(ctx, lake));
    this.paintShadows(ctx, landscape.props);
    ctx.restore();
  }

  paintDecor(ctx) {
    const { palette } = this.look;
    for (const camp of this.map.landscape.camps) {
      for (const { kind, x, y } of CAMP_TYPES[camp.type].decor) DecorPainter.paint(ctx, kind, camp.x + x, camp.y + y, palette);
    }
  }

  paintPaths(ctx, paths) {
    const { palette } = this.look;
    const { path } = this.settings;
    for (const [color, width, opacity] of [[palette.pathEdge, path.width + path.edge * 2, path.edgeOpacity], [palette.path, path.width, path.opacity]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      for (const points of paths) {
        ctx.moveTo(...points[0]);
        for (let index = 1; index < points.length - 1; index++) {
          const [x, y] = points[index];
          const [nextX, nextY] = points[index + 1];
          ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
        }
        ctx.lineTo(...points[points.length - 1]);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  paintEarth(ctx, { x, y }) {
    const { radius, opacity } = this.settings.earth;
    const { earth } = this.look.palette;
    const gradient = ctx.createRadialGradient(x, y, radius * 0.35, x, y, radius);
    gradient.addColorStop(0, earth);
    gradient.addColorStop(1, `${earth}00`);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  paintTiles(ctx, { tiles }) {
    const { palette } = this.look;
    ctx.globalAlpha = this.settings.ruins.tiles.opacity;
    ctx.fillStyle = palette.tile;
    ctx.strokeStyle = palette.stoneShadow;
    ctx.lineWidth = 1.5;
    for (const { x, y, size, angle } of tiles) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.roundRect(-size / 2, -size * 0.4, size, size * 0.8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  paintPavement(ctx, { x, y, halfWidth, halfHeight, style, tiles }) {
    const { floor, floorEdge, tile, tileEdge, floorOpacity } = SETTLEMENT_STYLES[style];
    const { radius, edge } = this.settings.pavement;
    ctx.save();
    ctx.globalAlpha = floorOpacity;
    ctx.beginPath();
    ctx.roundRect(x - halfWidth, y - halfHeight, halfWidth * 2, halfHeight * 2, radius);
    ctx.fillStyle = floor;
    ctx.fill();
    ctx.strokeStyle = floorEdge;
    ctx.lineWidth = edge;
    ctx.stroke();
    ctx.clip();
    ctx.fillStyle = tile;
    ctx.strokeStyle = tileEdge;
    ctx.lineWidth = 1.5;
    for (const slab of tiles) {
      ctx.globalAlpha = floorOpacity * slab.alpha;
      ctx.beginPath();
      ctx.roundRect(slab.x, slab.y, slab.width, slab.height, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  paintWater(ctx, bodies = this.bodies) {
    const { colors, shoreWidth, wetSand, depth, bankShade } = this.look.water;
    const layer = (color, offset, alpha = 1) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      for (const body of bodies) {
        body.trace(ctx, offset);
        ctx.fill();
      }
    };
    ctx.strokeStyle = colors.sandEdge;
    ctx.lineWidth = 3;
    for (const body of bodies) {
      body.trace(ctx, shoreWidth);
      ctx.stroke();
    }
    layer(colors.sand, shoreWidth);
    layer(colors.wetSand, wetSand);
    layer(bankShade.color, 0);
    layer(colors.shallow, -1.5);
    for (let step = 0; step < depth.softSteps; step++) layer(colors.middle, -depth.shallow - step * depth.softness, 2 / depth.softSteps);
    for (let step = 0; step < depth.softSteps; step++) layer(colors.deep, -this.settings.river.deepInset - step * depth.softness * 2, 1 / depth.softSteps);
    ctx.globalAlpha = 1;
  }

  paintShadows(ctx, props) {
    const { palette, shadow } = this.look;
    const { view } = this.settings;
    ctx.fillStyle = palette.tealShadow;
    ctx.globalAlpha = shadow.opacity;
    for (const { kind, x, y } of props) {
      const { shade } = view[kind];
      ctx.beginPath();
      ctx.ellipse(x + shadow.x * 1.5, y + shadow.y * 0.4, shade[0], shade[1], 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
