import { Shatter } from '../../cinematics/worldEnd/Shatter.js';
import { SKY } from '../../data/zenSky.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { PictureShelf } from '../PictureShelf.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;

export class OpenSky {
  constructor({ width, height }) {
    this.width = width;
    this.height = height;
    this.age = 0;
    this.shelf = new PictureShelf();
    const random = new SeededRandom(SKY.seed);
    this.plates = this.layPlates(random);
    this.twinkles = Array.from({ length: SKY.twinkles.count }, () => ({ ...this.outside(random, 10, SKY.margin * 0.8), size: random.range(...SKY.twinkles.size), rate: random.range(...SKY.twinkles.rate), late: random.range(0, TAU) }));
    this.pieces = Array.from({ length: SKY.pieces.count }, () => this.loosen(random));
  }

  layPlates(random) {
    const { width, height } = this;
    const { rings, jitter } = SKY.plates;
    const center = { x: width / 2, y: height / 2 };
    const sites = [center, ...rings.flatMap(({ count, x, y }, ring) => Array.from({ length: count }, (_, index) => {
      const angle = ((index + ring * 0.5) / count) * TAU;
      return { x: center.x + (Math.cos(angle) * x + random.range(-jitter, jitter)) * width, y: center.y + (Math.sin(angle) * y + random.range(-jitter, jitter)) * height };
    }))];
    return Shatter.cells(this.outline(random), sites).map(({ points }) => this.settle(points, random));
  }

  outline(random) {
    const { width, height } = this;
    const { inset, corner: [wide, tall] } = SKY.edge;
    const near = () => random.range(...inset);
    const cut = (size) => size * random.range(0.6, 1);
    return [
      { x: near(), y: cut(tall) }, { x: cut(wide), y: near() }, { x: width - cut(wide), y: near() }, { x: width - near(), y: cut(tall) },
      { x: width - near(), y: height - cut(tall) }, { x: width - cut(wide), y: height - near() }, { x: cut(wide), y: height - near() }, { x: near(), y: height - cut(tall) },
    ];
  }

  settle(points, random) {
    const { gap: [small, large], push, turn } = SKY.plates;
    const middle = Shatter.center(points);
    const away = { x: middle.x / this.width - 0.5, y: middle.y / this.height - 0.5 };
    const far = Math.min(1, Math.hypot(away.x, away.y) * 2);
    const size = Math.sqrt(middle.area);
    const shrink = 1 - (small + (large - small) * far) / size;
    const angle = random.range(-turn, turn) * far;
    return this.roughen(points, random).map(({ x, y }) => {
      const dx = (x - middle.x) * shrink;
      const dy = (y - middle.y) * shrink;
      return { x: middle.x + dx * Math.cos(angle) - dy * Math.sin(angle) + away.x * push * 2 * far, y: middle.y + dx * Math.sin(angle) + dy * Math.cos(angle) + away.y * push * 2 * far };
    });
  }

  roughen(points, random) {
    const { step, rough } = SKY.plates;
    return points.flatMap((point, index) => {
      const next = points[(index + 1) % points.length];
      const parts = Math.max(1, Math.round(Math.hypot(next.x - point.x, next.y - point.y) / step));
      return Array.from({ length: parts }, (_, part) => ({
        x: point.x + ((next.x - point.x) * part) / parts + random.range(-rough, rough),
        y: point.y + ((next.y - point.y) * part) / parts + random.range(-rough, rough),
      }));
    });
  }

  outside(random, near, far) {
    const { width, height } = this;
    const away = random.range(near, far);
    const along = random.range(0, 2 * (width + height));
    if (along < width) return { x: along, y: -away };
    if (along < width * 2) return { x: along - width, y: height + away };
    if (along < width * 2 + height) return { x: -away, y: along - width * 2 };
    return { x: width + away, y: along - width * 2 - height };
  }

  loosen(random) {
    const { near, far, size, bob, rate } = SKY.pieces;
    const wide = random.range(...size);
    const corners = 5 + Math.floor(random.range(0, 3));
    const outline = Array.from({ length: corners }, (_, index) => {
      const angle = ((index + random.range(-0.25, 0.25)) / corners) * TAU;
      const reach = wide * random.range(0.72, 1.1);
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.72 };
    });
    return { ...this.outside(random, near + wide, far), outline, wide, bob: random.range(...bob), rate: random.range(...rate), late: random.range(0, TAU), turn: random.range(-SKY.pieces.turn, SKY.pieces.turn) };
  }

  get picture() {
    return this.shelf.take('sky', () => this.paint());
  }

  paint() {
    const { margin } = SKY;
    const canvas = Object.assign(document.createElement('canvas'), { width: this.width + margin * 2, height: this.height + margin * 2 });
    const ctx = canvas.getContext('2d');
    const random = new SeededRandom(SKY.seed + 1);
    OpenSky.heavens(ctx, canvas, random, SKY.stars.count);
    ctx.translate(margin, margin);
    this.paintSides(ctx);
    ctx.globalCompositeOperation = 'destination-out';
    this.trace(ctx);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = SKY.night.opacity;
    ctx.fillStyle = SKY.night.color;
    ctx.fill();
    ctx.globalAlpha = SKY.rim.opacity;
    ctx.strokeStyle = SKY.rim.color;
    ctx.lineWidth = SKY.rim.width;
    ctx.lineJoin = 'round';
    ctx.stroke();
    return canvas;
  }

  static heavens(ctx, { width, height }, random, stars) {
    const { colors, haze } = SKY;
    const paint = ctx.createLinearGradient(0, 0, width * 0.3, height);
    paint.addColorStop(0, colors.top);
    paint.addColorStop(0.5, colors.middle);
    paint.addColorStop(1, colors.bottom);
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, width, height);
    for (let index = 0; index < haze.count; index++) GlowDisc.render(ctx, random.next() * width, random.next() * height, random.range(...haze.reach), colors.haze[index % colors.haze.length], haze.opacity);
    for (let index = 0; index < stars; index++) {
      const size = random.range(...SKY.stars.size);
      ctx.globalAlpha = random.range(0.35, 1);
      ctx.fillStyle = colors.star[index % colors.star.length];
      ctx.beginPath();
      ctx.arc(random.next() * width, random.next() * height, size / 2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  paintSides(ctx) {
    const { depth, dark, light, edge } = SKY.side;
    for (const [drop, color] of [[depth, dark], [edge, light]]) {
      ctx.save();
      ctx.translate(0, drop);
      this.trace(ctx);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }
  }

  trace(ctx) {
    ctx.beginPath();
    this.plates.forEach((points) => Shatter.trace(ctx, points));
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    ctx.drawImage(this.picture, -SKY.margin, -SKY.margin);
    this.renderTwinkles(ctx);
    this.pieces.forEach((piece) => this.renderPiece(ctx, piece));
  }

  renderTwinkles(ctx) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    for (const { x, y, size, rate, late } of this.twinkles) {
      const shine = Math.max(0, Math.sin(this.age * rate + late)) ** 3;
      if (shine < 0.02) continue;
      const long = size * (1 + shine);
      ctx.globalAlpha = shine;
      ctx.beginPath();
      [[0, -long], [size * 0.3, 0], [0, long], [-size * 0.3, 0]].forEach(([dx, dy]) => ctx.lineTo(x + dx, y + dy));
      ctx.closePath();
      [[-long, 0], [0, size * 0.3], [long, 0], [0, -size * 0.3]].forEach(([dx, dy], index) => (index ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  renderPiece(ctx, { x, y, outline, wide, bob, rate, late, turn }) {
    const { top, shade, side, line } = SKY.pieces;
    const sway = Math.sin(this.age * rate + late);
    const trace = () => {
      ctx.beginPath();
      Shatter.trace(ctx, outline);
    };
    ctx.save();
    ctx.translate(x, y + sway * bob);
    ctx.rotate(turn * sway);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    ctx.save();
    ctx.translate(0, wide * 0.34);
    trace();
    ctx.fillStyle = side;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    trace();
    ctx.fillStyle = wide > 26 ? top : shade;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
}
