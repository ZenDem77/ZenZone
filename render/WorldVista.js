import { CONFIG } from '../data/config.js';
import { VISTAS, VISTA_BLEED } from '../data/crossing.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { SeededRandom } from './SeededRandom.js';

const TAU = Math.PI * 2;

export class WorldVista {
  constructor(id) {
    this.settings = VISTAS[id];
    const { width, height } = CONFIG.canvas;
    this.width = width;
    this.height = height;
    const random = new SeededRandom(this.settings.seed);
    const { clouds, trees, ground, drift, stars = 0 } = this.settings;
    const list = (count, make) => Array.from({ length: count }, (_, index) => make(index));
    this.stars = list(stars, () => ({ x: random.next() * width, y: random.next() * height * 0.5, size: random.range(0.6, 2), phase: random.next() * TAU }));
    this.clouds = list(clouds.count, () => ({ x: random.next() * width, y: random.range(...clouds.y) * height, size: random.range(60, 150) }));
    this.trees = list(trees.count, (index) => {
      const side = index % 2 ? 1 : -1;
      const x = width / 2 + side * random.range(0.17, 0.56) * width;
      return { x, y: this.groundAt(x) + random.range(2, 26), size: random.range(...trees.size), color: random.pick(trees.colors), phase: random.next() * TAU };
    }).sort((a, b) => a.y - b.y);
    this.flecks = list(90, () => {
      const x = random.next() * width;
      return { x, y: this.groundAt(x) + 12 + random.next() * height * 0.18, size: random.range(1.5, 4), color: random.pick(ground.flecks) };
    });
    this.drift = list(drift.count, () => ({ x: random.next() * width, y: random.next() * height, size: random.range(...drift.size), color: random.pick(drift.colors), phase: random.next() * TAU, pace: random.range(0.7, 1.4) }));
  }

  groundAt(x) {
    return this.height * this.settings.ground.y - 16 * Math.sin((x / this.width) * Math.PI);
  }

  render(ctx, time) {
    this.renderSky(ctx, time);
    this.settings.ridges.forEach((ridge) => this.renderRidge(ctx, ridge));
    this.settings.falls?.forEach((fall) => this.renderFall(ctx, fall, time));
    this.renderGround(ctx);
    this.trees.forEach((tree) => this.renderTree(ctx, tree, time));
    this.renderDrift(ctx, time);
  }

  renderSky(ctx, time) {
    const { width, height } = this;
    const { sky, orb, clouds } = this.settings;
    const shade = ctx.createLinearGradient(0, 0, 0, height * 0.8);
    sky.forEach((color, index) => shade.addColorStop(index / (sky.length - 1), color));
    ctx.fillStyle = shade;
    ctx.fillRect(-VISTA_BLEED, -VISTA_BLEED, width + VISTA_BLEED * 2, height + VISTA_BLEED * 2);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    this.stars.forEach(({ x, y, size, phase }) => {
      ctx.globalAlpha = 0.4 + 0.5 * Math.sin(time * 2 + phase) ** 2;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
    const at = { x: orb.x * width, y: orb.y * height };
    GlowDisc.render(ctx, at.x, at.y, orb.radius * 3.4, orb.glow, 0.6);
    ctx.fillStyle = orb.color;
    ctx.beginPath();
    ctx.arc(at.x, at.y, orb.radius, 0, TAU);
    ctx.fill();
    if (orb.craters) this.renderCraters(ctx, at, orb);
    ctx.save();
    ctx.fillStyle = clouds.color;
    this.clouds.forEach(({ x, y, size }) => {
      ctx.globalAlpha = clouds.opacity;
      const drifted = ((x + time * clouds.drift + size * 2) % (width + size * 4)) - size * 2;
      ctx.beginPath();
      ctx.ellipse(drifted, y, size, size * 0.17, 0, 0, TAU);
      ctx.ellipse(drifted + size * 0.3, y - size * 0.1, size * 0.5, size * 0.17, 0, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  renderCraters(ctx, { x, y }, { radius, glow }) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = glow;
    for (const [dx, dy, size] of [[-0.35, -0.2, 0.22], [0.28, 0.12, 0.28], [-0.1, 0.45, 0.16], [0.2, -0.5, 0.12]]) {
      ctx.beginPath();
      ctx.arc(x + dx * radius, y + dy * radius, size * radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  ridgeAt({ y, rise, wave, phase, sharp }, x) {
    const fold = (value) => 1 - Math.abs(Math.sin(value));
    const shape = sharp ? fold(x / wave / 2 + phase) * 0.72 + fold(x / (wave * 0.8) + phase * 2) * 0.28 : 0.5 + 0.35 * Math.sin(x / wave + phase) + 0.15 * Math.sin(x / (wave * 0.4) + phase * 3);
    return y * this.height + rise * (0.5 - shape);
  }

  renderRidge(ctx, ridge) {
    const { width, height } = this;
    const trace = () => {
      for (let x = -VISTA_BLEED; x <= width + VISTA_BLEED; x += 8) ctx.lineTo(x, this.ridgeAt(ridge, x));
    };
    ctx.fillStyle = ridge.color;
    ctx.beginPath();
    ctx.moveTo(-VISTA_BLEED, height + VISTA_BLEED);
    trace();
    ctx.lineTo(width + VISTA_BLEED, height + VISTA_BLEED);
    ctx.fill();
    if (!ridge.snow) return;
    const line = ridge.y * height - ridge.rise * 0.04;
    ctx.fillStyle = ridge.snow;
    ctx.beginPath();
    for (let x = -VISTA_BLEED; x <= width + VISTA_BLEED; x += 8) ctx.lineTo(x, Math.min(line, this.ridgeAt(ridge, x)));
    for (let x = width + VISTA_BLEED; x >= -VISTA_BLEED; x -= 8) {
      const top = this.ridgeAt(ridge, x);
      ctx.lineTo(x, top >= line ? line : top + (line - top) * (0.55 + 0.3 * Math.sin(x * 0.21)));
    }
    ctx.fill();
  }

  renderFall(ctx, { x, top, bottom, width }, time) {
    const { height } = this;
    const left = x * this.width - width / 2;
    const from = top * height;
    const tall = (bottom - top) * height;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left + width * 0.2, from);
    ctx.lineTo(left + width * 0.8, from);
    ctx.lineTo(left + width, from + tall);
    ctx.lineTo(left, from + tall);
    ctx.clip();
    ctx.fillStyle = '#cfe9ee';
    ctx.fillRect(left, from, width, tall);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([34, 22]);
    for (let line = 0; line < 6; line++) {
      ctx.lineDashOffset = -time * 230 - line * 17;
      ctx.beginPath();
      ctx.moveTo(left + width * (0.24 + line * 0.11), from);
      ctx.lineTo(left + width * (0.06 + line * 0.18), from + tall);
      ctx.stroke();
    }
    ctx.restore();
    GlowDisc.render(ctx, left + width / 2, from + tall, width * 1.1, '#ffffff', 0.5);
  }

  renderGround(ctx) {
    const { width, height } = this;
    const { color, edge } = this.settings.ground;
    ctx.beginPath();
    ctx.moveTo(-VISTA_BLEED, height + VISTA_BLEED);
    for (let x = -VISTA_BLEED; x <= width + VISTA_BLEED; x += 16) ctx.lineTo(x, this.groundAt(x));
    ctx.lineTo(width + VISTA_BLEED, height + VISTA_BLEED);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 6;
    ctx.stroke();
    this.flecks.forEach(({ x, y, size, color: fleck }) => {
      ctx.fillStyle = fleck;
      ctx.beginPath();
      ctx.ellipse(x, y, size, size * 0.6, 0, 0, TAU);
      ctx.fill();
    });
  }

  renderTree(ctx, { x, y, size, color, phase }, time) {
    const { kind, trunk } = this.settings.trees;
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(1, 0, 0.025 * Math.sin(time * 1.4 + phase), 1, 0, 0);
    ctx.fillStyle = trunk;
    ctx.fillRect(-size * 0.07, -size * 0.7, size * 0.14, size * 0.7);
    ctx.fillStyle = color;
    ctx.strokeStyle = trunk;
    ctx.lineWidth = 2.5;
    if (kind === 'pine') this.tracePine(ctx, size);
    else this.traceCrown(ctx, size, kind === 'maple' ? 9 : 6, kind === 'maple' ? 0.13 : 0.07);
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  tracePine(ctx, size) {
    ctx.beginPath();
    for (const [low, high, half] of [[0.2, 0.95, 0.38], [0.6, 1.3, 0.3], [1, 1.65, 0.21]]) {
      ctx.moveTo(-size * half, -size * low);
      ctx.lineTo(0, -size * high);
      ctx.lineTo(size * half, -size * low);
      ctx.closePath();
    }
  }

  traceCrown(ctx, size, lobes, depth) {
    ctx.beginPath();
    for (let step = 0; step <= 40; step++) {
      const angle = (step / 40) * TAU;
      const reach = size * 0.52 * (1 + depth * Math.sin(angle * lobes));
      ctx.lineTo(Math.cos(angle) * reach, -size * 1.02 + Math.sin(angle) * reach * 0.9);
    }
    ctx.closePath();
  }

  renderDrift(ctx, time) {
    const { width, height } = this;
    const { kind, fall, wind } = this.settings.drift;
    this.drift.forEach(({ x, y, size, color, phase, pace }) => {
      const left = (x + time * wind * pace + Math.sin(time * 1.6 + phase) * 26 + width) % width;
      const top = (y + time * fall * pace) % height;
      ctx.save();
      ctx.translate(left, top);
      ctx.fillStyle = color;
      ctx.beginPath();
      if (kind === 'snow') ctx.arc(0, 0, size, 0, TAU);
      else {
        ctx.rotate(time * 2 * pace + phase);
        ctx.ellipse(0, 0, size, size * (0.25 + 0.3 * Math.abs(Math.sin(time * 3 + phase))), 0, 0, TAU);
      }
      ctx.fill();
      ctx.restore();
    });
  }
}
