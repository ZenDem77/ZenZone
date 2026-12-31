import { CONFIG } from '../../data/config.js';
import { MOON_COLORS, STILL_WATER } from '../../data/moonglassScreen.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;

export class StillWater {
  constructor() {
    const { seed, stars, mist } = STILL_WATER;
    const random = new SeededRandom(seed);
    const { widest } = CONFIG.canvas;
    this.stars = Array.from({ length: stars.count }, () => ({ x: random.next() * widest, y: random.next() * stars.height, size: random.range(...stars.size), phase: random.next() * TAU }));
    this.mist = Array.from({ length: mist.count }, () => ({ x: random.next() * widest, y: random.range(...mist.y), size: random.range(...mist.size), drift: random.range(...mist.drift) }));
    this.shelf = null;
  }

  render(ctx, { time, horizon, x, mirror, mist = MOON_COLORS.mist, draw, reflect = draw }) {
    this.renderSky(ctx, time, horizon);
    draw(ctx);
    this.renderDepth(ctx, horizon);
    this.renderMirror(ctx, { time, horizon, x, ...mirror }, reflect);
    this.renderMist(ctx, time, horizon, mist);
  }

  renderSky(ctx, time, horizon) {
    const { width } = CONFIG.canvas;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    MOON_COLORS.sky.forEach((color, index) => sky.addColorStop(index, color));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, horizon);
    ctx.save();
    const { globalAlpha: alpha } = ctx;
    ctx.fillStyle = MOON_COLORS.star;
    for (const { x, y, size, phase } of this.stars) {
      if (y > horizon - 6 || x > width) continue;
      ctx.globalAlpha = alpha * (0.35 + 0.3 * Math.sin(time * STILL_WATER.stars.rate + phase));
      ctx.fillRect(x, y, size, size);
    }
    ctx.restore();
  }

  renderDepth(ctx, horizon) {
    const { width, height } = CONFIG.canvas;
    const [top, middle, deep] = MOON_COLORS.water;
    const depth = ctx.createLinearGradient(0, horizon, 0, height);
    depth.addColorStop(0, top);
    depth.addColorStop(0.3, middle);
    depth.addColorStop(1, deep);
    ctx.fillStyle = depth;
    ctx.fillRect(0, horizon, width, height - horizon);
  }

  shelfOf(width, height) {
    if (!this.shelf || this.shelf.width !== width || this.shelf.height !== height) this.shelf = Object.assign(document.createElement('canvas'), { width, height });
    return this.shelf;
  }

  renderMirror(ctx, { time, horizon, x, width, depth, opacity, squash }, reflect) {
    const { strip, rate, wave, sway } = STILL_WATER.mirror;
    const tall = Math.ceil(depth / squash);
    const left = x - width / 2;
    const shelf = this.shelfOf(width, tall);
    const inner = shelf.getContext('2d');
    inner.setTransform(1, 0, 0, 1, 0, 0);
    inner.clearRect(0, 0, width, tall);
    inner.translate(-left, tall - horizon);
    reflect(inner);
    for (let row = 0; row + strip <= depth; row += strip) {
      const share = row / depth;
      ctx.save();
      ctx.globalAlpha *= opacity * (1 - share);
      ctx.translate(left + Math.sin(time * rate + row * wave) * (sway[0] + (sway[1] - sway[0]) * share), horizon + row + strip);
      ctx.scale(1, -1);
      ctx.drawImage(shelf, 0, tall - (row + strip) / squash, width, strip / squash, 0, 0, width, strip);
      ctx.restore();
    }
  }

  renderMist(ctx, time, horizon, color) {
    const { flat, opacity } = STILL_WATER.mist;
    const { width } = CONFIG.canvas;
    for (const { x, y, size, drift } of this.mist) {
      ctx.save();
      ctx.translate(((x + time * drift) % (width + size * 2)) - size, horizon + y);
      ctx.scale(1, flat);
      GlowDisc.render(ctx, 0, 0, size, color, opacity);
      ctx.restore();
    }
  }

  static ripple(ctx, x, y, age, reach) {
    const { time, late, flat, opacity, width } = STILL_WATER.ripple;
    if (age < 0 || age >= time) return;
    ctx.save();
    const { globalAlpha: alpha } = ctx;
    ctx.strokeStyle = MOON_COLORS.ring;
    ctx.lineWidth = width;
    for (const start of late) {
      const share = (age - start) / (time - start);
      if (share <= 0) continue;
      const size = (1 - (1 - share) ** 3) * reach;
      ctx.globalAlpha = alpha * opacity * (1 - share);
      ctx.beginPath();
      ctx.ellipse(x, y, size, size * flat, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}
