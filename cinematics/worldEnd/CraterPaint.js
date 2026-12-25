import { SeededRandom } from '../../render/SeededRandom.js';
import { FLOOR } from '../../data/worldEnd/floor.js';
import { InkShow } from './InkShow.js';
import { Shatter } from './Shatter.js';

const TAU = Math.PI * 2;
const { colors: COLORS, light: LIGHT, shine: SHINE } = FLOOR;

export class CraterPaint {
  constructor(crater, { room, grounds, spot }) {
    this.crater = crater;
    this.room = room;
    this.grounds = grounds;
    this.spot = spot;
    this.random = new SeededRandom(FLOOR.seed + 1);
  }

  static size(reach) {
    return Math.round(reach * 2.4);
  }

  paint() {
    const { crater } = this;
    const size = CraterPaint.size(crater.reach);
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const ctx = canvas.getContext('2d');
    ctx.translate(size / 2, size / 2);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.paintRays(ctx);
    this.paintRifts(ctx);
    this.paintBase(ctx);
    crater.list.forEach((piece) => this.paintSlab(ctx, piece));
    this.paintScorch(ctx);
    this.paintRubble(ctx);
    return canvas;
  }

  paintRays(ctx) {
    const { random, crater: { reach } } = this;
    const { count, from, long, wide, strength } = FLOOR.rays;
    for (let index = 0; index < count; index++) {
      const way = ((index + random.range(-0.5, 0.5)) / count) * TAU;
      const start = random.range(...from) * reach;
      const end = start + random.range(...long) * reach;
      const half = random.range(...wide);
      const fade = ctx.createRadialGradient(0, 0, start, 0, 0, end);
      fade.addColorStop(0, COLORS.dust);
      fade.addColorStop(1, `${COLORS.dust}00`);
      ctx.globalAlpha = strength * random.range(0.5, 1);
      ctx.fillStyle = fade;
      ctx.beginPath();
      ctx.moveTo(Math.cos(way) * start, Math.sin(way) * start);
      ctx.lineTo(Math.cos(way - half) * end, Math.sin(way - half) * end);
      ctx.lineTo(Math.cos(way + half * random.range(0.4, 1)) * end, Math.sin(way + half) * end);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  paintRifts(ctx) {
    this.crater.rifts.forEach(({ points, width }) => {
      const line = points.map(({ x, y }) => [x, y]);
      ctx.globalAlpha = 0.28;
      InkShow.taper(ctx, line.map(([x, y]) => [x - LIGHT[0] * 1.6, y - LIGHT[1] * 1.6]), width, COLORS.pale);
      ctx.globalAlpha = 0.9;
      InkShow.taper(ctx, line, width, COLORS.base);
    });
    ctx.globalAlpha = 1;
  }

  paintBase(ctx) {
    ctx.strokeStyle = COLORS.base;
    ctx.fillStyle = COLORS.base;
    ctx.lineWidth = 1.5;
    this.crater.list.forEach(({ outline, far }) => {
      ctx.globalAlpha = 1 - 0.35 * far;
      ctx.beginPath();
      Shatter.trace(ctx, outline);
      ctx.fill();
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  paintSlab(ctx, piece) {
    const { top, depth, far } = piece;
    const near = 1 - far;
    [[1.5, 0.2], [0.8, 0.34]].forEach(([scale, opacity]) => {
      ctx.save();
      ctx.translate(-LIGHT[0] * depth * scale, -LIGHT[1] * depth * scale);
      ctx.globalAlpha = opacity * near;
      ctx.fillStyle = COLORS.base;
      ctx.beginPath();
      Shatter.trace(ctx, top);
      ctx.fill();
      ctx.restore();
    });
    [[1, COLORS.edge], [0.55, COLORS.wall]].forEach(([share, color]) => {
      ctx.save();
      ctx.translate(0, depth * 0.62 * share);
      ctx.fillStyle = color;
      ctx.globalAlpha = Math.min(1, 0.4 + near);
      ctx.beginPath();
      Shatter.trace(ctx, top);
      ctx.fill();
      ctx.restore();
    });
    ctx.save();
    ctx.beginPath();
    Shatter.trace(ctx, top);
    ctx.clip();
    this.paintTop(ctx, piece);
    ctx.restore();
    CraterPaint.paintEdges(ctx, piece);
  }

  paintTop(ctx, piece) {
    const { spot, room, grounds } = this;
    const { center, size, world, from, tone, lean, way, far } = piece;
    const box = [center.x - size * 2.4, center.y - size * 2.4, size * 4.8, size * 4.8];
    if (world === null) ctx.drawImage(room, -spot.x, -spot.y);
    else {
      const { width, height } = grounds[world];
      const [x, y] = [[from.x, width], [from.y, height]].map(([share, long]) => size * 1.7 + share * (long - size * 3.4));
      ctx.drawImage(grounds[world], center.x - x, center.y - y);
    }
    const facing = -(Math.cos(way) * LIGHT[0] + Math.sin(way) * LIGHT[1]) * lean + tone;
    ctx.globalAlpha = facing > 0 ? facing * SHINE.up : -facing * SHINE.down;
    ctx.fillStyle = facing > 0 ? COLORS.pale : COLORS.shade;
    ctx.fillRect(...box);
    const [dx, dy] = [Math.cos(way) * size * 1.1, Math.sin(way) * size * 1.1];
    const slope = ctx.createLinearGradient(center.x - dx, center.y - dy, center.x + dx, center.y + dy);
    slope.addColorStop(0, COLORS.shade);
    slope.addColorStop(0.7, `${COLORS.shade}00`);
    ctx.globalAlpha = SHINE.inner * Math.min(1, lean + 0.12);
    ctx.fillStyle = slope;
    ctx.fillRect(...box);
    ctx.globalAlpha = 1;
    if (size * size > FLOOR.slab.small) this.paintHairs(ctx, piece, 1 - far * 0.5);
  }

  paintHairs(ctx, { top, center }, strength) {
    const { random } = this;
    const { dark, wide } = FLOOR.hairs;
    for (let index = 0; index < 2; index++) {
      const from = random.pick(top);
      const line = [[from.x, from.y]];
      const long = random.range(0.4, 0.9);
      for (let step = 1; step <= 4; step++) {
        const share = (step / 4) * long;
        line.push([from.x + (center.x - from.x) * share + random.range(-5, 5), from.y + (center.y - from.y) * share + random.range(-5, 5)]);
      }
      ctx.globalAlpha = dark * strength;
      InkShow.taper(ctx, line, wide, COLORS.base);
    }
    ctx.globalAlpha = 1;
  }

  static paintEdges(ctx, { top, far }) {
    const strength = 1 - far * 0.62;
    const turned = top.reduce((sum, point, index) => {
      const next = top[(index + 1) % top.length];
      return sum + point.x * next.y - next.x * point.y;
    }, 0) > 0 ? 1 : -1;
    top.forEach((point, index) => {
      const next = top[(index + 1) % top.length];
      const long = Math.hypot(next.x - point.x, next.y - point.y) || 1;
      const facing = (((next.y - point.y) * LIGHT[0] - (next.x - point.x) * LIGHT[1]) / long) * turned;
      ctx.globalAlpha = strength * (facing > 0 ? facing * SHINE.pale : -facing * SHINE.dark);
      ctx.strokeStyle = facing > 0 ? COLORS.pale : COLORS.base;
      ctx.lineWidth = facing > 0 ? 1.3 : 2;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  paintScorch(ctx) {
    const { reach } = this.crater;
    const burn = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
    FLOOR.scorch.forEach(([share, opacity]) => burn.addColorStop(share, `${COLORS.scorch}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`));
    ctx.fillStyle = burn;
    ctx.beginPath();
    ctx.arc(0, 0, reach, 0, TAU);
    ctx.fill();
  }

  paintRubble(ctx) {
    const { random, crater: { reach } } = this;
    const { count, from, spread, size, colors } = FLOOR.rubble;
    for (let index = 0; index < count; index++) {
      const way = random.range(0, TAU);
      const share = random.next() ** 1.5;
      const far = (from + spread * share) * reach;
      const wide = size[0] + (size[1] - size[0]) * random.next() ** 2.2 * (1 - share * 0.55);
      CraterPaint.stone(ctx, Math.cos(way) * far, Math.sin(way) * far, wide, random.pick(colors), random);
    }
  }

  static stone(ctx, x, y, size, color, random) {
    const corners = random.int(5, 7);
    const start = random.range(0, TAU);
    const ring = Array.from({ length: corners }, (_, index) => {
      const turn = start + ((index + random.range(-0.25, 0.25)) / corners) * TAU;
      const wide = size * random.range(0.72, 1.1);
      return { x: x + Math.cos(turn) * wide, y: y + Math.sin(turn) * wide * 0.9 };
    });
    const fill = (points, tint, opacity) => {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = tint;
      ctx.beginPath();
      Shatter.trace(ctx, points);
      ctx.fill();
    };
    const moved = (scale, dx, dy) => ring.map((point) => ({ x: x + (point.x - x) * scale + dx, y: y + (point.y - y) * scale + dy }));
    fill(moved(1.12, -LIGHT[0] * size * 0.55, -LIGHT[1] * size * 0.55), COLORS.base, 0.5);
    fill(ring, COLORS.edge, 1);
    fill(moved(0.94, 0, -size * 0.1), color, 0.92);
    fill(moved(0.5, LIGHT[0] * size * 0.26, LIGHT[1] * size * 0.26), COLORS.pale, 0.24);
    ctx.globalAlpha = 1;
  }
}
