import { DUNGEON_ROOM, DUNGEON_VIEW } from '../data/dungeons.js';
import { GroundLight } from './GroundLight.js';
import { MapRenderer } from './MapRenderer.js';
import { PictureShelf } from './PictureShelf.js';
import { SeededRandom } from './SeededRandom.js';

const TAU = Math.PI * 2;

export class DungeonRenderer {
  constructor(map) {
    this.map = map;
    this.time = 0;
    this.shelf = new PictureShelf();
    this.grass = { hasPlantNear: () => false, pinwheelNear: () => null };
    const random = new SeededRandom(map.seed).fork(9);
    this.motes = Array.from({ length: DUNGEON_VIEW.motes.count }, () => ({ x: random.range(0, map.width), y: random.range(0, map.height), phase: random.next(), size: random.range(0.6, 1.4) }));
    this.lamps = this.createLamps();
  }

  createLamps() {
    const { lampSpacing, wallThickness } = DUNGEON_VIEW;
    const { width, height } = this.map;
    const rows = Math.floor(height / lampSpacing);
    const lamps = [];
    for (let index = 0; index < rows; index++) {
      const y = (height * (index + 0.5)) / rows;
      lamps.push({ x: -wallThickness / 2, y }, { x: width + wallThickness / 2, y });
    }
    for (const share of [0.12, 0.88]) lamps.push({ x: width * share, y: -DUNGEON_VIEW.wallHeight / 2 });
    return lamps;
  }

  update(dt) {
    this.time += dt;
  }

  bake() {
    return this.shelf.take('room', () => this.paint());
  }

  paint() {
    const { pad } = DUNGEON_VIEW;
    const { width, height } = this.map;
    const canvas = MapRenderer.createCanvas(width + pad * 2, height + pad * 2);
    const ctx = canvas.getContext('2d');
    ctx.translate(pad, pad);
    this.paintRock(ctx);
    this.paintFloor(ctx, new SeededRandom(this.map.seed));
    this.paintRunner(ctx);
    this.paintWalls(ctx, new SeededRandom(this.map.seed).fork(3));
    this.map.stonework.forEach((pillar) => this.paintPillar(ctx, pillar));
    this.paintVignette(ctx);
    return canvas;
  }

  paintRock(ctx) {
    const { pad } = DUNGEON_VIEW;
    ctx.fillStyle = this.map.theme.rock;
    ctx.fillRect(-pad, -pad, this.map.width + pad * 2, this.map.height + pad * 2);
  }

  paintFloor(ctx, random) {
    const { tile, shade, crackChance } = DUNGEON_VIEW;
    const { theme, width, height } = this.map;
    for (let row = 0; row * tile < height; row++) {
      for (let column = 0; column * tile < width; column++) {
        const x = column * tile;
        const y = row * tile;
        ctx.fillStyle = (row + column) % 2 ? theme.floor : theme.floorAlt;
        ctx.fillRect(x, y, tile, tile);
        ctx.globalAlpha = random.next() * shade;
        ctx.fillStyle = random.next() < 0.5 ? '#ffffff' : '#000000';
        ctx.fillRect(x, y, tile, tile);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = theme.seam;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, tile, tile);
        if (random.next() < crackChance) this.paintCrack(ctx, x, y, random);
      }
    }
  }

  paintCrack(ctx, x, y, random) {
    const { tile } = DUNGEON_VIEW;
    ctx.beginPath();
    let point = { x: x + random.range(0.1, 0.4) * tile, y };
    ctx.moveTo(point.x, point.y);
    for (let step = 1; step <= 4; step++) {
      point = { x: point.x + random.range(-0.12, 0.22) * tile, y: y + (step / 5) * tile };
      ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
  }

  paintRunner(ctx) {
    const { runnerWidth } = DUNGEON_VIEW;
    const { theme, width, height } = this.map;
    const left = width / 2 - runnerWidth / 2;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = theme.runner;
    ctx.fillRect(left, 0, runnerWidth, height);
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = theme.trim;
    ctx.lineWidth = 2;
    for (const inset of [8, 14]) {
      for (const x of [left + inset, left + runnerWidth - inset]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
    }
    const { x, y } = DUNGEON_ROOM.prize;
    ctx.lineWidth = 3;
    for (const radius of [96, 108]) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.stroke();
    }
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * 60, y + Math.sin(angle) * 60);
      ctx.lineTo(x + Math.cos(angle + 0.18) * 92, y + Math.sin(angle + 0.18) * 92);
      ctx.lineTo(x + Math.cos(angle - 0.18) * 92, y + Math.sin(angle - 0.18) * 92);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  paintWalls(ctx, random) {
    const { wallHeight, wallThickness, outline } = DUNGEON_VIEW;
    const { theme, width, height } = this.map;
    const side = wallThickness;
    ctx.fillStyle = theme.wallTop;
    ctx.fillRect(-side, -wallHeight - side, width + side * 2, side);
    ctx.fillRect(-side, -wallHeight, side, height + wallHeight + side);
    ctx.fillRect(width, -wallHeight, side, height + wallHeight + side);
    ctx.fillRect(-side, height, width + side * 2, side);
    ctx.fillStyle = theme.wall;
    ctx.fillRect(0, -wallHeight, width, wallHeight);
    ctx.strokeStyle = theme.wallTop;
    ctx.lineWidth = 1.5;
    const brick = wallHeight / 3;
    for (let row = 0; row < 3; row++) {
      const y = -wallHeight + row * brick;
      for (let x = row % 2 ? -34 : 0; x < width; x += 68) {
        const from = Math.max(0, x);
        ctx.globalAlpha = random.range(0.25, 0.7);
        ctx.strokeRect(from, y, Math.min(width, x + 68) - from, brick);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = theme.trim;
    ctx.fillRect(0, -wallHeight, width, 4);
    const shadow = ctx.createLinearGradient(0, 0, 0, 70);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, width, 70);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, width, height);
    ctx.strokeRect(-side, -wallHeight - side, width + side * 2, height + wallHeight + side * 2);
  }

  paintPillar(ctx, { x, y, width, height }) {
    const { pillarFace, outline } = DUNGEON_VIEW;
    const { theme } = this.map;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.roundRect(x - 6, y + 8, width + 20, height + 8, 10);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.fillStyle = theme.wall;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.wallTop;
    ctx.beginPath();
    ctx.roundRect(x, y - 6, width, height - pillarFace + 6, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = theme.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 9, y + 3, width - 18, height - pillarFace - 12, 4);
    ctx.stroke();
    ctx.fillStyle = theme.glow;
    ctx.beginPath();
    const middle = { x: x + width / 2, y: y + (height - pillarFace) / 2 - 3 };
    [[0, -12], [8, 0], [0, 12], [-8, 0]].forEach(([dx, dy]) => ctx.lineTo(middle.x + dx, middle.y + dy));
    ctx.fill();
  }

  paintVignette(ctx) {
    const { pad, vignette } = DUNGEON_VIEW;
    const { theme, width, height } = this.map;
    const reach = Math.hypot(width, height) / 2;
    const gradient = ctx.createRadialGradient(width / 2, height / 2, reach * vignette.inner, width / 2, height / 2, reach * vignette.outer);
    gradient.addColorStop(0, `${theme.rock}00`);
    gradient.addColorStop(1, theme.rock);
    ctx.globalAlpha = vignette.opacity;
    ctx.fillStyle = gradient;
    ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);
    ctx.globalAlpha = 1;
  }

  render(ctx) {
    ctx.drawImage(this.bake(), -DUNGEON_VIEW.pad, -DUNGEON_VIEW.pad);
    this.renderLamps(ctx);
  }

  renderLamps(ctx) {
    const { size, radius, opacity, pulse, rate } = DUNGEON_VIEW.lamp;
    const { theme } = this.map;
    this.lamps.forEach(({ x, y }, index) => {
      const wave = 1 + Math.sin(this.time * rate + index * 1.7) * pulse;
      GroundLight.render(ctx, x, y, radius * wave, { color: theme.glow, opacity });
      ctx.fillStyle = theme.glow;
      ctx.strokeStyle = DUNGEON_VIEW.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      [[0, -1.5], [0.9, 0], [0, 1.5], [-0.9, 0]].forEach(([dx, dy]) => ctx.lineTo(x + dx * size, y + dy * size));
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    });
  }

  renderCanopy(ctx) {
    const { rise, sway, size } = DUNGEON_VIEW.motes;
    const { theme, height } = this.map;
    ctx.save();
    ctx.fillStyle = theme.mote;
    for (const mote of this.motes) {
      const y = (((mote.y - this.time * rise * mote.size) % height) + height) % height;
      ctx.globalAlpha = 0.25 + 0.35 * Math.sin((this.time * 0.6 + mote.phase) * TAU) ** 2;
      ctx.beginPath();
      ctx.arc(mote.x + Math.sin(this.time * 0.8 + mote.phase * TAU) * sway, y, size * mote.size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
