import { MOONGLASS_VIEW } from '../data/arena.js';
import { CONFIG } from '../data/config.js';
import { SETTLEMENT_STYLES } from '../data/settlements.js';
import { PictureShelf } from './PictureShelf.js';
import { SeededRandom } from './SeededRandom.js';
import { TerrainPainter } from './TerrainPainter.js';

export class MapImage {
  constructor(map, createCanvas) {
    this.map = map;
    this.look = map.look;
    this.createCanvas = createCanvas;
    this.shelf = new PictureShelf();
    this.smallShelf = new PictureShelf(1);
  }

  get canvas() {
    return this.shelf.take('map', () => this.build());
  }

  build() {
    const { map } = this;
    const { scale, pad } = this.settings;
    this.look = map.look;
    const canvas = this.createCanvas(Math.ceil((map.width + pad * 2) * scale), Math.ceil((map.height + pad * 2) * scale));
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(pad, pad);
    const paint = () => this.paint(ctx, new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(90));
    paint();
    for (const biome of map.biomes) {
      this.look = biome.look;
      biome.clip(ctx, paint);
    }
    return canvas;
  }

  get settings() {
    return CONFIG.worldMap.image;
  }

  draw(ctx, x, y, scale) {
    const { pad } = this.settings;
    ctx.drawImage(this.canvas, x - pad * scale, y - pad * scale, (this.map.width + pad * 2) * scale, (this.map.height + pad * 2) * scale);
  }

  small(scale) {
    return this.smallShelf.take(scale, () => {
      const { pad } = this.settings;
      const picture = this.createCanvas(Math.ceil((this.map.width + pad * 2) * scale), Math.ceil((this.map.height + pad * 2) * scale));
      const ctx = picture.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.canvas, 0, 0, picture.width, picture.height);
      return picture;
    });
  }

  drawSmall(ctx, x, y, scale, reach) {
    const { pad, smallDetail } = this.settings;
    const picture = this.small(scale * smallDetail);
    const left = Math.max(0, reach.left - (x - pad * scale));
    const top = Math.max(0, reach.top - (y - pad * scale));
    const width = Math.min(picture.width / smallDetail - left, reach.size);
    const height = Math.min(picture.height / smallDetail - top, reach.size);
    if (width <= 0 || height <= 0) return;
    ctx.drawImage(picture, left * smallDetail, top * smallDetail, width * smallDetail, height * smallDetail, x - pad * scale + left, y - pad * scale + top, width, height);
  }

  paint(ctx, random) {
    const { map, look } = this;
    const terrain = new TerrainPainter(map, look);
    this.paintRim(ctx, random);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, map.width, map.height, this.settings.corner);
    ctx.fillStyle = look.palette.grass;
    ctx.fill();
    ctx.clip();
    this.paintBlotches(ctx, random);
    if (map.landscape) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      terrain.paintPaths(ctx, map.landscape.paths);
      map.landscape.camps.forEach((camp) => terrain.paintEarth(ctx, camp));
      map.landscape.ruins.forEach((ruin) => terrain.paintTiles(ctx, ruin));
      map.landscape.settlements.forEach((settlement) => terrain.paintPavement(ctx, settlement));
    }
    terrain.paintWater(ctx, map.ponds);
    if (map.landscape?.moonglass) this.paintMoonglass(ctx, map.landscape.moonglass);
    map.ponds.forEach((pond) => pond.crossings?.forEach((crossing) => this.paintCrossing(ctx, crossing)));
    map.obstacles.filter((rock) => !rock.kind || rock.kind === 'falls').forEach((rock) => this.paintRock(ctx, rock));
    map.landscape?.props.forEach((prop) => this.paintProp(ctx, prop));
    ctx.restore();
    ctx.strokeStyle = look.map.ink;
    ctx.lineWidth = this.settings.outline;
    ctx.beginPath();
    ctx.roundRect(0, 0, map.width, map.height, this.settings.corner);
    ctx.stroke();
  }

  paintMoonglass(ctx, { x, y, pool }) {
    const { rim, deep, moon } = MOONGLASS_VIEW.colors;
    [[rim, 1.22], [deep, 1], [moon, 0.42]].forEach(([color, share]) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, pool * share, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  paintRim(ctx, random) {
    const { map, look } = this;
    const { pad, peaks } = this.settings;
    const around = (map.width + map.height) * 2;
    ctx.fillStyle = look.map.rim;
    ctx.fillRect(-pad, -pad, map.width + pad * 2, map.height + pad * 2);
    const count = Math.round(around / peaks.spacing);
    const points = Array.from({ length: count }, (_, index) => {
      const at = (index / count) * around;
      const out = random.range(0.15, 0.8) * pad;
      if (at < map.width) return { x: at, y: -out };
      if (at < map.width + map.height) return { x: map.width + out, y: at - map.width };
      if (at < map.width * 2 + map.height) return { x: at - map.width - map.height, y: map.height + out };
      return { x: -out, y: at - map.width * 2 - map.height };
    }).sort((a, b) => a.y - b.y);
    for (const { x, y } of points) {
      const size = random.range(peaks.min, peaks.max);
      ctx.fillStyle = random.pick(look.palette.mountains);
      ctx.beginPath();
      ctx.moveTo(x - size, y + size * 0.6);
      ctx.lineTo(x, y - size * 0.8);
      ctx.lineTo(x + size, y + size * 0.6);
      ctx.fill();
      ctx.fillStyle = look.palette.stoneTop;
      ctx.beginPath();
      ctx.moveTo(x - size * 0.28, y - size * 0.4);
      ctx.lineTo(x, y - size * 0.8);
      ctx.lineTo(x + size * 0.28, y - size * 0.4);
      ctx.fill();
    }
  }

  paintBlotches(ctx, random) {
    const { map, look } = this;
    const { blotches } = this.settings;
    const { grassLight, grassDark } = look.palette;
    const count = Math.round((map.width * map.height) / blotches.area);
    ctx.globalAlpha = blotches.opacity;
    for (let index = 0; index < count; index++) {
      ctx.fillStyle = index % 2 ? grassLight : grassDark;
      ctx.beginPath();
      ctx.ellipse(random.range(0, map.width), random.range(0, map.height), random.range(blotches.min, blotches.max), random.range(blotches.min, blotches.max) * 0.6, random.range(-0.5, 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  paintCrossing(ctx, { type, x, y, angle, length, width }) {
    const { palette } = this.look;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = type === 'bridge' ? CONFIG.landscape.river.bridge.colors[1] : palette.stoneTop;
    ctx.fillRect(-width / 2, -length / 2, width, length);
    ctx.restore();
  }

  paintRock(ctx, rock) {
    const { palette, water } = this.look;
    const depth = rock.depth ?? this.settings.rockDepth;
    ctx.fillStyle = palette.stoneShadow;
    ctx.beginPath();
    ctx.roundRect(rock.x, rock.y, rock.width, rock.height, 26);
    ctx.fill();
    ctx.fillStyle = palette.stoneTop;
    ctx.beginPath();
    ctx.roundRect(rock.x, rock.y, rock.width, rock.height - depth, 26);
    ctx.fill();
    if (rock.kind !== 'falls') return;
    ctx.fillStyle = water.colors.shallow;
    ctx.fillRect(rock.baseX - rock.stream / 2, rock.y + 40, rock.stream, rock.height - 30);
    ctx.fillStyle = CONFIG.landscape.fall.foam;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(rock.baseX - rock.stream / 2 - 12, rock.baseY - 12, rock.stream + 24, 30);
    ctx.globalAlpha = 1;
  }

  paintBuilding(ctx, { base, style, variant }) {
    const { roofs, wallSide, outline } = SETTLEMENT_STYLES[style];
    const { rise, border } = this.settings.building;
    const height = base.height + rise;
    ctx.fillStyle = wallSide;
    ctx.strokeStyle = outline;
    ctx.lineWidth = border;
    ctx.beginPath();
    ctx.rect(base.x, base.y - rise, base.width, height);
    ctx.fill();
    ctx.stroke();
    if (base.width < rise * 2) return;
    ctx.fillStyle = roofs[variant % roofs.length];
    ctx.fillRect(base.x, base.y - rise, base.width, height * 0.6);
  }

  paintProp(ctx, { kind, x, y, species, style, variant, base }) {
    const { trees, palette } = this.map.lookAt({ x, y });
    const { tree, post } = this.settings;
    if (kind === 'waypoint') return;
    if (style) {
      this.paintBuilding(ctx, { base, style, variant });
      return;
    }
    if (kind !== 'tree') {
      ctx.fillStyle = kind === 'pillar' ? palette.stoneShadow : post.color;
      ctx.beginPath();
      ctx.roundRect(x - post.size, y - post.size * 1.6, post.size * 2, post.size * 1.6, 8);
      ctx.fill();
      return;
    }
    const [mid, dark, light] = trees[species];
    for (const [color, radius, lift] of [[dark, tree.size, 0], [mid, tree.size * 0.85, 10], [light, tree.size * 0.4, 22]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x - lift * 0.3, y - 24 - lift, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
