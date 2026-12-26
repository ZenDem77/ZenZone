import { SeededRandom } from '../../render/SeededRandom.js';
import { FLAT } from '../../data/worldEnd/flat.js';
import { Shatter } from './Shatter.js';

const TAU = Math.PI * 2;

export class BreakingWorld {
  constructor(name, painting) {
    this.settings = FLAT.worlds[name];
    this.side = this.settings.side;
    this.painting = painting;
    const seed = FLAT.seeds[name];
    this.plates = this.breakUp(new SeededRandom(seed * 31));
    this.lamps = this.light(new SeededRandom(seed * 53));
  }

  get disc() {
    return this.painting.picture;
  }

  breakUp(random) {
    const contact = { x: -this.side, y: 0 };
    const sites = [];
    while (sites.length < FLAT.plates.count) {
      const reach = 0.04 + 1.5 * random.next() ** 1.5;
      const angle = (this.side < 0 ? Math.PI : 0) + random.range(-1.45, 1.45);
      const site = { x: contact.x + Math.cos(angle) * reach, y: Math.sin(angle) * reach };
      if (Math.hypot(site.x, site.y) < 0.99) sites.push(site);
    }
    return Shatter.cells(Shatter.circle(0.998, 90), sites).map(({ points }) => {
      const center = Shatter.center(points);
      const reach = Math.hypot(center.x - contact.x, center.y);
      return {
        center,
        reach,
        size: Math.sqrt(center.area),
        points: points.map(({ x, y }) => ({ x: x - center.x, y: y - center.y })),
        at: reach * 2.9 + random.range(0, 0.4),
        flight: { x: -this.side * random.range(0.02, 0.26), y: Math.sign(center.y || 1) * random.range(0.05, 0.4) + center.y * 0.5 },
        spin: random.range(-1.5, 1.5),
        lift: random.range(0.05, 0.4),
      };
    });
  }

  light(random) {
    return Array.from({ length: 90 }, () => {
      const angle = random.range(0, TAU);
      const reach = 0.95 * Math.sqrt(random.next());
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, off: random.next(), size: random.range(0.6, 1.3) };
    }).filter(({ x }) => x * this.side > 0.1);
  }

  renderSky(ctx, x, y, radius, strength = 1) {
    const { sky, skyDeep, side } = { ...this.settings, side: this.side };
    ctx.save();
    ctx.globalAlpha *= strength;
    for (const [color, grow, shift, opacity] of [[skyDeep, 1.13, 0.035, 0.18], [skyDeep, 1.075, 0.022, 0.34], [sky, 1.03, 0.012, 0.8]]) {
      ctx.globalAlpha = opacity * strength;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x - side * radius * shift, y - radius * shift * 0.7, radius * grow, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  render(ctx, { x, y, radius, broken = -1, lamps = 1, sky = 1, time = 0 }) {
    this.renderSky(ctx, x, y, radius, sky);
    ctx.drawImage(this.disc, x - radius, y - radius, radius * 2, radius * 2);
    this.renderLamps(ctx, x, y, radius, lamps, time);
    if (broken <= -0.6) return;
    this.renderHoles(ctx, x, y, radius, broken);
    this.renderCracks(ctx, x, y, radius, broken);
    this.plates.filter((plate) => broken > plate.at).sort((a, b) => a.at - b.at).forEach((plate) => this.renderPlate(ctx, x, y, radius, plate, broken - plate.at));
  }

  renderLamps(ctx, x, y, radius, lamps, time) {
    ctx.save();
    ctx.fillStyle = '#ffd58a';
    for (const lamp of this.lamps) {
      if (lamp.off > lamps) continue;
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 5 + lamp.off * 40);
      const size = lamp.size * Math.max(1.6, radius * 0.0075);
      ctx.fillRect(x + lamp.x * radius - size / 2, y + lamp.y * radius - size / 2, size, size);
    }
    ctx.restore();
  }

  place(ctx, x, y, radius, points) {
    points.forEach((point, index) => ctx[index ? 'lineTo' : 'moveTo'](x + point.x * radius, y + point.y * radius));
    ctx.closePath();
  }

  renderHoles(ctx, x, y, radius, broken) {
    const open = this.plates.filter((plate) => broken > plate.at);
    if (!open.length) return;
    const cx = x - this.side * radius;
    const heat = ctx.createRadialGradient(cx, y, 0, cx, y, radius * 1.25);
    FLAT.plates.hole.forEach((color, index) => heat.addColorStop(index / (FLAT.plates.hole.length - 1), color));
    ctx.save();
    ctx.beginPath();
    open.forEach(({ center, points }) => this.place(ctx, x + center.x * radius, y + center.y * radius, radius, points));
    ctx.fillStyle = heat;
    ctx.fill();
    ctx.strokeStyle = heat;
    ctx.lineWidth = Math.max(1.5, radius * 0.006);
    ctx.stroke();
    ctx.restore();
  }

  renderCracks(ctx, x, y, radius, broken) {
    ctx.save();
    ctx.lineJoin = 'round';
    for (const plate of this.plates) {
      const near = Math.min(1, (broken + 0.6 - plate.at * 0.6) / 0.5);
      if (near <= 0 || broken > plate.at) continue;
      ctx.beginPath();
      this.place(ctx, x + plate.center.x * radius, y + plate.center.y * radius, radius, plate.points);
      ctx.globalAlpha = near * 0.35;
      ctx.strokeStyle = '#ff6a2a';
      ctx.lineWidth = radius * 0.03;
      ctx.stroke();
      ctx.globalAlpha = near;
      ctx.strokeStyle = near > 0.7 ? '#fff0c2' : '#ff9a4a';
      ctx.lineWidth = radius * 0.008 * near;
      ctx.stroke();
    }
    ctx.restore();
  }

  renderPlate(ctx, x, y, radius, plate, age) {
    const travel = 1 - Math.exp(-age * 1.15);
    const lift = 1 + plate.lift * travel;
    const px = x + (plate.center.x + plate.flight.x * travel) * radius;
    const py = y + (plate.center.y + plate.flight.y * travel * 1.4) * radius;
    const thick = radius * Math.min(0.05, plate.size * 0.22) * Math.min(1, age * 4);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(plate.spin * travel);
    ctx.scale(lift, lift * (1 - 0.35 * travel * Math.abs(plate.spin) * 0.5));
    ctx.beginPath();
    this.place(ctx, this.side * -thick * 0.5, thick, radius, plate.points);
    ctx.fillStyle = FLAT.plates.edge;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, radius * 0.006);
    ctx.strokeStyle = '#ff8a3c';
    ctx.stroke();
    ctx.beginPath();
    this.place(ctx, 0, 0, radius, plate.points);
    ctx.save();
    ctx.clip();
    ctx.drawImage(this.disc, (-plate.center.x - 1) * radius, (-plate.center.y - 1) * radius, radius * 2, radius * 2);
    ctx.restore();
    ctx.strokeStyle = FLAT.palette.ink;
    ctx.stroke();
    ctx.restore();
  }
}
