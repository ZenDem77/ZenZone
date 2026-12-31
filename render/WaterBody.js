import { CONFIG } from '../data/config.js';
import { PictureShelf } from './PictureShelf.js';
import { WaterSurface } from './WaterSurface.js';

export class WaterBody {
  constructor(pond, random, createCanvas, settings = CONFIG.water) {
    this.settings = settings;
    this.pond = pond;
    this.createCanvas = createCanvas;
    this.surface = new WaterSurface(pond, random.fork(1), createCanvas);
    this.lilyPads = this.createLilyPads(random.fork(2));
    this.reeds = this.createReeds(random.fork(3));
    this.pebbles = this.createPebbles(random.fork(4));
    this.shelf = new PictureShelf();
  }

  get size() {
    return (this.pond.extent + this.settings.canvasPadding) * 2;
  }

  get crowd() {
    return Math.max(1, this.pond.maxRadius / this.settings.crowdRadius);
  }

  createLilyPads(random) {
    const { lilyPads, depth } = this.settings;
    return Array.from({ length: Math.round(lilyPads.count * this.crowd) }, () => ({
      ...this.pond.innerPoint(random, lilyPads.area, depth.shallow),
      rotation: random.next() * Math.PI * 2,
      phase: random.next() * Math.PI * 2,
      scale: random.range(lilyPads.minScale, lilyPads.maxScale),
      flower: random.next() < lilyPads.flower.chance,
    }));
  }

  createReeds(random) {
    const { reeds } = this.settings;
    const start = random.next() * Math.PI * 2;
    return Array.from({ length: Math.round(reeds.count * this.crowd) }, (_, index) => {
      const angle = start + (index / Math.round(reeds.count * this.crowd)) * Math.PI * 2 + random.range(-0.25, 0.25);
      const radius = this.pond.radiusAt(angle) + this.pond.shoreWidth * 0.3;
      return {
        x: this.pond.x + Math.cos(angle) * radius,
        y: this.pond.y + Math.sin(angle) * radius,
        phase: random.next() * Math.PI * 2,
        stalks: Array.from({ length: random.int(reeds.minStalks, reeds.maxStalks) }, (_, stalk) => ({
          offset: (stalk - 1) * reeds.spread + random.range(-1, 1),
          lean: random.range(-reeds.lean, reeds.lean),
          height: random.range(reeds.minHeight, reeds.maxHeight),
        })),
      };
    });
  }

  createPebbles(random) {
    const { pebbles } = this.settings;
    return Array.from({ length: Math.round(pebbles.count * this.crowd) }, () => {
      const angle = random.next() * Math.PI * 2;
      const radius = this.pond.radiusAt(angle) - random.range(pebbles.minInset, pebbles.maxInset);
      return { x: this.pond.x + Math.cos(angle) * radius, y: this.pond.y + Math.sin(angle) * radius, size: random.range(pebbles.minSize, pebbles.maxSize) };
    });
  }

  paint() {
    const { size } = this;
    const canvas = this.createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    ctx.translate(size / 2 - this.pond.x, size / 2 - this.pond.y);
    if (this.pond.baked) this.paintDetails(ctx);
    else this.paintStatic(ctx);
    return canvas;
  }

  paintStatic(ctx) {
    const { pond } = this;
    const { colors, wetSand } = this.settings;
    ctx.lineJoin = 'round';
    ctx.fillStyle = colors.sand;
    pond.trace(ctx, pond.shoreWidth);
    ctx.fill();
    ctx.strokeStyle = colors.sandEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = colors.wetSand;
    pond.trace(ctx, wetSand);
    ctx.fill();
    this.paintDepth(ctx);
    this.paintDetails(ctx);
  }

  paintDetails(ctx) {
    this.paintPebbles(ctx);
    this.surface.paintStillCaustics(ctx);
    this.paintBankShade(ctx);
  }

  paintDepth(ctx) {
    const { colors, depth } = this.settings;
    const { pond } = this;
    ctx.fillStyle = colors.shallow;
    pond.trace(ctx, 0);
    ctx.fill();
    ctx.globalAlpha = 1 / depth.softSteps;
    ctx.fillStyle = colors.middle;
    for (let step = 0; step < depth.softSteps; step++) {
      pond.trace(ctx, -depth.shallow - step * depth.softness);
      ctx.fill();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const reach = Math.max(1, pond.maxRadius - depth.shallow);
    const gradient = ctx.createRadialGradient(pond.x, pond.y, 0, pond.x, pond.y, reach);
    gradient.addColorStop(0, colors.deep);
    gradient.addColorStop(depth.deepShare, `${colors.deep}aa`);
    gradient.addColorStop(1, `${colors.deep}00`);
    ctx.fillStyle = gradient;
    pond.trace(ctx, -depth.shallow);
    ctx.fill();
  }

  paintPebbles(ctx) {
    const { pebbles } = this.settings;
    ctx.save();
    ctx.globalAlpha = pebbles.opacity;
    ctx.fillStyle = pebbles.color;
    for (const pebble of this.pebbles) {
      ctx.beginPath();
      ctx.ellipse(pebble.x, pebble.y, pebble.size, pebble.size * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  paintBankShade(ctx) {
    const { bankShade } = this.settings;
    const { pond } = this;
    ctx.save();
    pond.trace(ctx, 0);
    ctx.clip();
    ctx.translate(bankShade.offset, bankShade.offset);
    ctx.globalAlpha = bankShade.opacity;
    ctx.strokeStyle = bankShade.color;
    ctx.lineWidth = bankShade.width;
    pond.trace(ctx, bankShade.width / 2);
    ctx.stroke();
    ctx.restore();
  }

  visible(view) {
    const reach = this.pond.extent + this.settings.canvasPadding;
    return this.pond.x + reach > view.left && this.pond.x - reach < view.right
      && this.pond.y + reach > view.top && this.pond.y - reach < view.bottom;
  }

  render(ctx, view, time, actors = []) {
    if (!this.visible(view)) return;
    const { size } = this;
    const near = [...actors.filter((actor) => Math.hypot(actor.x - this.pond.x, actor.y - this.pond.y) < size), ...(this.pond.stirs?.() ?? [])];
    ctx.drawImage(this.shelf.take('water', () => this.paint()), this.pond.x - size / 2, this.pond.y - size / 2);
    this.surface.render(ctx, time, view);
    this.pond.renderDeep?.(ctx, view);
    this.renderLilyPads(ctx, time, near, view);
    this.renderReeds(ctx, time, near, view);
  }

  static still = { x: 0, y: 0, turn: 0, torn: 0 };

  static push(point, actors, { reach, distance }) {
    const push = { x: 0, y: 0 };
    for (const actor of actors) {
      const dx = point.x - actor.x;
      const dy = point.y - actor.y;
      const away = Math.hypot(dx, dy);
      const strength = 1 - away / (reach + actor.radius);
      if (strength <= 0 || away === 0) continue;
      push.x += (dx / away) * distance * strength;
      push.y += (dy / away) * distance * strength;
    }
    return push;
  }

  renderLilyPads(ctx, time, actors, view) {
    const { lilyPads } = this.settings;
    const { bob, shadow, flower } = lilyPads;
    const notch = (lilyPads.notchDegrees * Math.PI) / 360;
    const width = lilyPads.width / 2;
    for (const pad of this.lilyPads) {
      const wave = time * bob.rate * Math.PI * 2 + pad.phase;
      const push = WaterBody.push(pad, actors, lilyPads.push);
      const tossed = this.pond.tossed?.(pad) ?? WaterBody.still;
      const x = pad.x + push.x + tossed.x + Math.sin(wave * 0.6) * bob.distance;
      const y = pad.y + push.y + tossed.y + Math.cos(wave) * bob.distance;
      if (!WaterSurface.near(view, x, y)) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pad.scale, pad.scale * (lilyPads.height / lilyPads.width));
      ctx.fillStyle = shadow.color;
      ctx.globalAlpha = shadow.opacity;
      ctx.beginPath();
      ctx.arc(shadow.offset, shadow.offset, width, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.rotate(pad.rotation + tossed.turn + Math.sin(wave) * bob.turn);
      ctx.fillStyle = lilyPads.color;
      ctx.strokeStyle = lilyPads.outline;
      ctx.lineWidth = lilyPads.outlineWidth;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, width, notch + tossed.torn, Math.PI * 2 - notch - tossed.torn * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (pad.flower) this.renderFlower(ctx, flower);
      ctx.restore();
    }
  }

  renderFlower(ctx, { petals, radius, color, center }) {
    ctx.fillStyle = color;
    for (let petal = 0; petal < petals; petal++) {
      const angle = (petal / petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * radius - radius, Math.sin(angle) * radius, radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(-radius, 0, radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  renderReeds(ctx, time, actors, view) {
    const { reeds } = this.settings;
    ctx.save();
    ctx.lineCap = 'round';
    for (const reed of this.reeds) {
      if (!WaterSurface.near(view, reed.x, reed.y)) continue;
      const push = WaterBody.push(reed, actors, reeds.push);
      const sway = Math.sin(time * reeds.sway.rate * Math.PI * 2 + reed.phase) * reeds.sway.angle;
      for (const stalk of reed.stalks) {
        const lean = stalk.lean + sway;
        const baseX = reed.x + stalk.offset;
        const tipX = baseX + Math.sin(lean) * stalk.height + push.x;
        const tipY = reed.y - Math.cos(lean) * stalk.height + push.y * 0.5;
        ctx.strokeStyle = reeds.color;
        ctx.lineWidth = reeds.lineWidth;
        ctx.beginPath();
        ctx.moveTo(baseX, reed.y);
        ctx.quadraticCurveTo(baseX, reed.y - stalk.height * 0.6, tipX, tipY);
        ctx.stroke();
        ctx.fillStyle = reeds.tipColor;
        ctx.beginPath();
        ctx.ellipse(tipX, tipY + reeds.tipLength * 0.3, reeds.tipWidth / 2, reeds.tipLength / 2, lean, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
