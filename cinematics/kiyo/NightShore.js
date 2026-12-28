import { DEEP } from '../../data/kiyo/deep.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../../render/SeededRandom.js';

const { shore } = DEEP;

export class NightShore {
  constructor() {
    const { width, height, seed } = shore;
    this.canvas = Object.assign(document.createElement('canvas'), { width, height });
    this.ctx = this.canvas.getContext('2d');
    this.random = new SeededRandom(seed);
    this.work = [() => this.sky(), ...shore.woods.map((wood) => () => this.wood(wood)), () => this.bank()];
  }

  static shared = null;

  static painted() {
    NightShore.shared ??= new NightShore();
    NightShore.shared.finish();
    return NightShore.shared.canvas;
  }

  static prepare() {
    NightShore.shared ??= new NightShore();
    NightShore.shared.work.shift()?.();
    return NightShore.shared.work.length === 0;
  }

  finish() {
    while (this.work.length) this.work.shift()();
  }

  shade(x0, y0, x1, y1, stops) {
    const shade = this.ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => shade.addColorStop(at, color));
    return shade;
  }

  sky() {
    const { ctx } = this;
    const { width, height, sky, moon, clouds } = shore;
    ctx.fillStyle = this.shade(0, 0, 0, height, sky);
    ctx.fillRect(0, 0, width, height);
    const at = { x: moon.x * width, y: moon.y * height };
    moon.halo.forEach(([radius, opacity]) => GlowDisc.render(ctx, at.x, at.y, radius, moon.glow, opacity));
    ctx.fillStyle = moon.color;
    ctx.globalAlpha = moon.opacity;
    ctx.beginPath();
    ctx.arc(at.x, at.y, moon.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    for (const [x, y, wide, tall, opacity] of moon.veils) {
      ctx.save();
      ctx.translate(at.x + x, at.y + y);
      ctx.scale(wide, tall);
      GlowDisc.render(ctx, 0, 0, moon.radius, sky[1][1], opacity);
      ctx.restore();
    }
    for (let index = 0; index < clouds.count; index++) {
      const y = this.random.range(0.02, clouds.low) * height;
      const x = this.random.next() * width;
      const near = Math.max(0, 1 - Math.hypot(x - at.x, (y - at.y) * 1.6) / clouds.lit);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(this.random.range(2.4, 5), this.random.range(0.35, 0.7));
      GlowDisc.render(ctx, 0, 0, this.random.range(50, 130), near > 0.25 ? clouds.bright : clouds.dark, near > 0.25 ? 0.1 * near : this.random.range(0.2, 0.42));
      ctx.restore();
    }
  }

  mist(base, { color, opacity, tall }) {
    const { ctx } = this;
    const { width, height } = shore;
    ctx.globalAlpha = opacity;
    ctx.fillStyle = this.shade(0, height * (base - tall), 0, height * base, [[0, `${color}00`], [0.8, color], [1, color]]);
    ctx.fillRect(0, height * (base - tall), width, height * (1 - base + tall));
    ctx.globalAlpha = 1;
  }

  wood({ base, gap, tall: [least, most], rim, colors, snow, mist, edges = 0 }) {
    const { width, height } = shore;
    for (let x = -gap; x < width + gap; x += gap * this.random.range(0.55, 1.4)) {
      const aside = Math.abs(x / width - 0.5) * 2;
      const lift = 1 + edges * aside * aside;
      const clump = 0.72 + 0.28 * Math.sin(x * 0.011 + base * 40) * Math.sin(x * 0.0047 + 1.7);
      if (this.random.next() < rim) continue;
      this.pine(x, height * (base + this.random.range(-0.004, 0.012)), height * this.random.range(least, most) * clump * lift, colors, snow);
    }
    if (mist) this.mist(base, mist);
  }

  pine(x, foot, tall, [dark, light], snow) {
    const { ctx } = this;
    const tiers = Math.max(6, Math.round(tall / 9));
    const wide = tall * this.random.range(0.17, 0.26);
    const lean = this.random.range(-0.02, 0.02) * tall;
    ctx.fillStyle = dark;
    ctx.fillRect(x - tall * 0.012, foot - tall * 0.2, tall * 0.024, tall * 0.2);
    for (let tier = tiers; tier >= 0; tier--) {
      const share = tier / tiers;
      const y = foot - tall * (1 - share * 0.9);
      const reach = wide * (0.05 + 0.95 * share ** 0.8) * this.random.range(0.62, 1.2);
      const drop = (tall / tiers) * 2;
      const middle = x + lean * (1 - share);
      const tips = [reach * this.random.range(0.85, 1.1), reach * this.random.range(0.85, 1.1)];
      ctx.fillStyle = tier % 2 ? dark : light;
      ctx.beginPath();
      ctx.moveTo(middle, y - drop * 0.9);
      ctx.quadraticCurveTo(middle + tips[0] * 0.35, y + drop * 0.12, middle + tips[0], y + drop * 0.62);
      for (let tooth = 3; tooth >= -3; tooth--) ctx.lineTo(middle + (tips[0] * tooth) / 4, y + drop * (tooth % 2 ? 0.3 : 0.66) * this.random.range(0.7, 1.15));
      ctx.lineTo(middle - tips[1], y + drop * 0.62);
      ctx.quadraticCurveTo(middle - tips[1] * 0.35, y + drop * 0.12, middle, y - drop * 0.9);
      ctx.fill();
      if (!snow || this.random.next() < 0.2) continue;
      ctx.fillStyle = snow;
      for (const [side, share_] of [[-1, 1], [1, 0.55]]) {
        const long = (side < 0 ? tips[1] : tips[0]) * this.random.range(0.6, 0.98) * share_;
        ctx.beginPath();
        ctx.moveTo(middle, y - drop * 0.72);
        ctx.quadraticCurveTo(middle + side * long * 0.4, y + drop * 0.02, middle + side * long, y + drop * 0.5);
        ctx.quadraticCurveTo(middle + side * long * 0.45, y + drop * 0.3, middle, y - drop * 0.38);
        ctx.fill();
      }
    }
  }

  bank() {
    const { ctx } = this;
    const { width, height, bank } = shore;
    const top = (x) => height * (bank.top + 0.012 * Math.sin(x * 0.006 + 1) + 0.006 * Math.sin(x * 0.023));
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 8) ctx.lineTo(x, top(x));
    ctx.lineTo(width, height);
    ctx.fillStyle = this.shade(0, height * bank.top, 0, height, bank.snow);
    ctx.fill();
    for (let index = 0; index < bank.drifts; index++) {
      const x = this.random.next() * width;
      ctx.save();
      ctx.translate(x, height * this.random.range(bank.top + 0.02, 0.99));
      ctx.scale(this.random.range(2.5, 6), 0.32);
      GlowDisc.render(ctx, 0, 0, this.random.range(14, 40), index % 2 ? bank.light : bank.shade, 0.22);
      ctx.restore();
    }
    for (let index = 0; index < bank.stones; index++) this.stone(this.random.next() * width, height * this.random.range(0.965, 1), this.random.range(5, 17));
    ctx.lineCap = 'round';
    for (let index = 0; index < bank.reeds; index++) {
      const x = (Math.floor(this.random.next() * bank.clumps) + 0.5) * (width / bank.clumps) + this.random.range(-26, 26);
      const tall = this.random.range(14, 46);
      ctx.strokeStyle = index % 3 ? bank.reed : bank.pale;
      ctx.lineWidth = this.random.range(1, 2.2);
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.quadraticCurveTo(x + this.random.range(-4, 4), height - tall * 0.6, x + this.random.range(-14, 10), height - tall);
      ctx.stroke();
    }
  }

  stone(x, y, size) {
    const { ctx } = this;
    const { bank } = shore;
    ctx.fillStyle = bank.stone;
    ctx.beginPath();
    ctx.ellipse(x, y, size * 1.2, size, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bank.light;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.ellipse(x - size * 0.12, y - size * 0.52, size * 0.9, size * 0.46, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
