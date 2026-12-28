import { FLICKER_SCENE } from '../../data/katana/flicker.js';
import { InkContext } from '../../render/InkContext.js';
import { MoonShape } from '../../render/MoonShape.js';
import { PictureShelf } from '../../render/PictureShelf.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { Easing } from '../Easing.js';
import { BrushStroke } from './BrushStroke.js';
import { InkCopy } from './InkCopy.js';

const TAU = Math.PI * 2;
const DEGREES = Math.PI / 180;
const { ink: INK, shares: SHARES, art: ART } = FLICKER_SCENE;

export class InkWorld {
  constructor({ player, path, beats, length, size, grassy }) {
    Object.assign(this, { player, path, beats, size });
    const random = new SeededRandom(ART.seed + 5);
    this.tone = Comfort.reduceFlashes ? 'calm' : 'pale';
    this.plan(random, length.copies);
    this.holes = this.planHoles(random);
    this.tufts = grassy ? this.planGround(random) : [];
    this.page = null;
    this.shelf = new PictureShelf();
  }

  static sheet(width, height) {
    return Object.assign(document.createElement('canvas'), { width, height });
  }

  get colors() {
    return INK[this.tone];
  }

  timeOf(share) {
    return this.beats.cut + (this.beats.silence - this.beats.cut) * share;
  }

  plan(random, count) {
    const { path, player } = this;
    const { along: { x: dx, y: dy }, from, angle, distance, targets } = path;
    const { copy, stroke, lane } = INK;
    const spots = targets.map((enemy) => (enemy.x - from.x) * dx + (enemy.y - from.y) * dy).sort((a, b) => a - b);
    this.strokes = Array.from({ length: count }, (_, index) => {
      const side = index % 2 ? 1 : -1;
      const even = distance * ((index + 0.75) / (count + 0.5));
      const reach = spots.length && index < spots.length ? spots[index] : even;
      const aside = random.range(-0.4, 0.4) * copy.side;
      return new BrushStroke({
        x: from.x + dx * reach - dy * aside, y: from.y + dy * reach + dx * aside,
        way: angle + side * random.range(...stroke.lean) * DEGREES, half: random.range(...stroke.half), bow: stroke.bow * side,
        at: this.timeOf(SHARES.first + ((SHARES.final - SHARES.first) * index) / Math.max(1, count - 1)),
      }, stroke, random);
    });
    this.copies = this.strokes.map(({ at }, index) => {
      const side = index % 2 ? 1 : -1;
      const reach = distance * ((index + 0.5) / count);
      return new InkCopy(player, { x: from.x + dx * reach + dy * copy.side * side, y: from.y + dy * reach - dx * copy.side * side, facing: angle + side * 0.42, move: copy.moves[index % copy.moves.length], at, slide: copy.slide });
    });
    const long = distance + lane.past * 2;
    this.lane = new BrushStroke({ x: from.x + dx * distance * 0.5, y: from.y + dy * distance * 0.5, way: angle, half: long / 2, bow: lane.bow, at: this.timeOf(SHARES.last) }, lane, random);
    this.stance = new InkCopy(player, { x: path.to.x, y: path.to.y, facing: angle, move: 'draw', at: this.lane.at, slide: Math.min(distance, 210) });
  }

  planGround(random) {
    const { count, reach: [wide, tall], blades, long } = INK.ground;
    const { from, along, distance } = this.path;
    return Array.from({ length: count }, () => ({
      x: from.x + along.x * distance * 0.5 + random.range(-wide, wide), y: from.y + along.y * distance * 0.5 + random.range(-tall, tall),
      blades: Array.from({ length: 2 + Math.floor(random.next() * (blades - 1)) }, () => ({ aside: random.range(-8, 8), long: random.range(...long), lean: random.range(-9, 9), width: random.range(1, 2.6) })),
    }));
  }

  planHoles(random) {
    const { count, size } = INK.drain;
    const { from, along, distance } = this.path;
    const jag = () => Array.from({ length: INK.drain.jag }, () => random.range(0.72, 1.24));
    return Array.from({ length: count }, (_, index) => {
      const across = (random.next() ** 1.4) * (index % 2 ? 1 : -1);
      const reach = random.range(-0.9, 1.9) * distance;
      return { x: from.x + along.x * reach - along.y * across * 520, y: from.y + along.y * reach + along.x * across * 520, size: random.range(...size), late: Math.abs(across) * INK.drain.late, jag: jag(), turn: random.range(0, TAU) };
    });
  }

  get marks() {
    return [...this.strokes, this.lane];
  }

  get paper() {
    return this.shelf.take('paper', () => this.paintPaper());
  }

  ready() {
    return this.paper;
  }

  paintPaper() {
    const { width, height } = this.size;
    const { colors } = this;
    const { fibers, washes } = INK;
    const random = new SeededRandom(ART.seed + 11);
    const sheet = InkWorld.sheet(width, height);
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = colors.paper;
    ctx.fillRect(0, 0, width, height);
    const around = ctx.createRadialGradient(width / 2, height / 2, height * 0.36, width / 2, height / 2, width * 0.62);
    around.addColorStop(0, `${colors.edge}00`);
    around.addColorStop(1, colors.edge);
    ctx.fillStyle = around;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = colors.edge;
    for (let index = 0; index < washes.count; index++) {
      const turn = random.range(0, TAU);
      const [x, y] = [width * (0.5 + Math.cos(turn) * random.range(0.42, 0.62)), height * (0.5 + Math.sin(turn) * random.range(0.44, 0.66))];
      ctx.globalAlpha = washes.opacity * random.range(0.4, 1);
      ctx.beginPath();
      InkWorld.blot(ctx, x, y, random.range(...washes.size) * (width / 1280), Array.from({ length: 11 }, () => random.range(0.78, 1.2)), random.range(0, TAU));
      ctx.fill();
    }
    ctx.strokeStyle = colors.shade;
    ctx.lineWidth = 0.8;
    for (let index = 0; index < fibers.count; index++) {
      const [x, y, turn, long] = [random.range(0, width), random.range(0, height), random.range(-0.5, 0.5), random.range(...fibers.long)];
      ctx.globalAlpha = fibers.opacity * random.range(0.3, 1);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + long * 0.5, y + random.range(-4, 4), x + Math.cos(turn) * long, y + Math.sin(turn) * long);
      ctx.stroke();
    }
    return sheet;
  }

  static blot(ctx, x, y, size, jag, turn) {
    const spot = (index) => {
      const angle = turn + (index / jag.length) * TAU;
      const reach = size * jag[index % jag.length];
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
    };
    const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ctx.moveTo(...middle(spot(jag.length - 1), spot(0)));
    jag.forEach((_, index) => ctx.quadraticCurveTo(...spot(index), ...middle(spot(index), spot(index + 1))));
  }

  litMoon(time) {
    const cuts = this.copies.filter(({ at }) => time >= at);
    const last = cuts.at(-1);
    if (!last) return 0;
    const step = 1 / this.copies.length;
    return step * (cuts.length - 1 + Easing.out(Easing.clamp01((time - last.at) / INK.stroke.draw)));
  }

  renderMoon(ctx, time) {
    const { colors, size: { width, height } } = this;
    const { radius, line, tilt, rise } = INK.moon;
    const size = height * radius * (1 + rise * Easing.out(Easing.clamp01((time - this.beats.cut) / (this.beats.silence - this.beats.cut))));
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.fillStyle = colors.edge;
    ctx.globalAlpha *= 0.35;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.09, 0, TAU);
    ctx.fill();
    ctx.globalAlpha /= 0.35;
    MoonShape.render(ctx, size, this.litMoon(time), { colors: { dark: colors.shade, ink: colors.edge, rim: colors.lit, light: colors.lit, body: colors.lit, shade: colors.crater }, tilt, line, back: 0.62 });
    ctx.restore();
  }

  renderGround(ctx) {
    ctx.save();
    ctx.globalAlpha *= INK.ground.opacity;
    ctx.fillStyle = this.colors.shade;
    ctx.beginPath();
    this.tufts.forEach(({ x, y, blades }) => blades.forEach(({ aside, long, lean, width }) => {
      ctx.moveTo(x + aside - width, y);
      ctx.quadraticCurveTo(x + aside + lean * 0.2, y - long * 0.6, x + aside + lean, y - long);
      ctx.quadraticCurveTo(x + aside + lean * 0.2 + width, y - long * 0.5, x + aside + width, y);
    }));
    ctx.fill();
    ctx.restore();
  }

  renderHalo(ctx, { x, y, radius }) {
    ctx.save();
    ctx.fillStyle = this.colors.line;
    ctx.globalAlpha *= 0.55;
    ctx.beginPath();
    ctx.arc(x, y, radius + INK.halo.width, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  renderFoe(ctx, enemy, clock, time) {
    const { colors, path } = this;
    const inked = InkContext.wrap(ctx, { paper: colors.body, ink: colors.line });
    if (!enemy.isBody) this.renderHalo(ctx, enemy);
    if (enemy.paintBody) enemy.paintBody(inked, null, enemy, clock);
    else enemy.render(inked, clock);
    if (enemy.renderFace && enemy.paintBody) enemy.renderFace(inked, clock, enemy);
    enemy.glare?.(ctx);
    const age = time - this.lane.at - INK.lane.draw * 0.5;
    if (age <= 0 || !path.targets.includes(enemy)) return;
    const reach = enemy.radius * INK.mark.over * Easing.out(Easing.clamp01(age / 0.05));
    ctx.save();
    ctx.strokeStyle = colors.mark;
    ctx.lineCap = 'round';
    ctx.lineWidth = INK.mark.width;
    ctx.beginPath();
    ctx.moveTo(enemy.x - path.along.x * reach, enemy.y - path.along.y * reach);
    ctx.lineTo(enemy.x + path.along.x * reach, enemy.y + path.along.y * reach);
    ctx.stroke();
    ctx.restore();
  }

  jolt(time) {
    const now = this.marks.findLast(({ at }) => time >= at);
    const age = now ? (time - now.at) / INK.jolt.life : 1;
    if (age >= 1) return { x: 0, y: 0 };
    const push = INK.jolt.size * (1 - age) ** 2 * Comfort.shake * (now === this.lane ? 2 : 1);
    return { x: Math.cos(now.way) * push, y: Math.sin(now.way) * push };
  }

  render(ctx, time, { camera, enemies, clock }) {
    this.ready();
    const { colors, size: { width, height } } = this;
    const { x, y } = this.jolt(time);
    ctx.save();
    ctx.drawImage(this.paper, 0, 0, width, height);
    ctx.translate(x, y);
    this.renderMoon(ctx, time);
    ctx.save();
    camera.apply(ctx);
    this.renderGround(ctx);
    const { calm, old: faded } = INK.stroke;
    const age = (stroke) => Easing.clamp01((time - stroke.at - INK.stroke.draw) / calm);
    this.strokes.forEach((stroke) => this.renderStroke(ctx, stroke, time, 1 - (1 - faded) * age(stroke), age(stroke) >= 1));
    this.lane.render(ctx, time, colors);
    this.copies.forEach((copy) => {
      const old = this.copies.filter(({ at }) => at > copy.at && time >= at).length + (time >= this.lane.at ? 1 : 0);
      copy.render(ctx, time, INK.stroke.draw, { paper: old ? colors.copy : colors.body, ink: colors.copyLine }, INK.copy.ghosts, INK.copy.fade ** old);
    });
    enemies.filter(({ alive }) => alive).forEach((enemy) => this.renderFoe(ctx, enemy, clock, time));
    this.strokes.forEach((stroke) => this.renderStroke(ctx, stroke, time, 1, age(stroke) < 1));
    this.stance.render(ctx, time, INK.lane.draw, { paper: colors.body, ink: colors.copyLine }, INK.copy.ghosts);
    ctx.restore();
    ctx.restore();
  }

  renderStroke(ctx, stroke, time, opacity, shown) {
    if (!shown || time < stroke.at) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    stroke.render(ctx, time, this.colors);
    ctx.restore();
  }

  renderDrain(ctx, time, share, world, painted = null) {
    const { width, height } = this.size;
    this.page ??= InkWorld.sheet(width, height);
    const page = this.page.getContext('2d');
    page.save();
    page.globalCompositeOperation = 'source-over';
    page.globalAlpha = 1;
    page.clearRect(0, 0, width, height);
    if (painted) page.drawImage(painted, 0, 0, width, height);
    else this.render(page, time, world);
    page.globalCompositeOperation = 'destination-out';
    page.fillStyle = '#000000';
    world.camera.apply(page);
    page.beginPath();
    this.holes.forEach(({ x, y, size, late, jag, turn }) => {
      const grown = Easing.inOut(Easing.clamp01((share - late) / (1 - INK.drain.late)));
      if (grown > 0) InkWorld.blot(page, x, y, size * grown, jag, turn);
    });
    page.fill();
    page.restore();
    ctx.save();
    ctx.globalAlpha *= 1 - share ** 5;
    ctx.drawImage(this.page, 0, 0, width, height);
    ctx.restore();
  }
}
