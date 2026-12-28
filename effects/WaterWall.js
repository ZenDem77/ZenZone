import { KIYO_FEEL } from '../data/kiyo/feel.js';
import { Smoothness } from '../systems/Smoothness.js';

const { every, life, high, out, lean, sheets, opacity, foam, beads } = KIYO_FEEL.wall;

export class WaterWall {
  constructor() {
    this.marks = [];
  }

  update(dt) {
    this.marks.forEach((mark) => { mark.age += dt; });
    this.marks = this.marks.filter(({ age }) => age < life);
  }

  raise({ x, y }, angle) {
    const last = this.marks.at(-1);
    if (last && last.age < life / 2 && Math.hypot(last.x - x, last.y - y) < every) return;
    this.marks.push({ x, y, angle, age: 0, wild: Math.sin(this.marks.length * 7.3 + x) });
  }

  edge({ x, y, angle, age, wild }, way, index) {
    const share = age / life;
    const last = this.marks.length - 1;
    const thin = Math.sin(Math.PI * Math.min(1, Math.max(0, index / (last + 0.4)))) ** 0.55;
    const tall = high * Math.sin(Math.PI * Math.min(1, share * 0.9 + 0.12)) * thin * (0.92 + 0.08 * wild);
    const aside = way * (out[0] + (out[1] - out[0]) * share);
    const [nx, ny] = [-Math.sin(angle), Math.cos(angle)];
    const foot = { x: x + nx * aside, y: y + ny * aside };
    return { foot, top: { x: foot.x + nx * way * tall * lean, y: foot.y + ny * way * tall * lean - tall }, share, tall };
  }

  static curve(ctx, spots) {
    spots.slice(1).forEach(({ x, y }, index) => ctx.quadraticCurveTo(spots[index].x, spots[index].y, (spots[index].x + x) / 2, (spots[index].y + y) / 2));
    ctx.lineTo(spots.at(-1).x, spots.at(-1).y);
  }

  static sheet(ctx, edges, from, to) {
    const at = (share) => edges.map(({ foot, top }) => ({ x: foot.x + (top.x - foot.x) * share, y: foot.y + (top.y - foot.y) * share }));
    const [low, tall] = [at(from), at(to).reverse()];
    ctx.beginPath();
    ctx.moveTo(low[0].x, low[0].y);
    WaterWall.curve(ctx, low);
    ctx.lineTo(tall[0].x, tall[0].y);
    WaterWall.curve(ctx, tall);
    ctx.closePath();
    ctx.fill();
  }

  render(ctx) {
    if (this.marks.length < 4) return;
    ctx.save();
    for (const way of [-1, 1]) {
      const edges = this.marks.map((mark, index) => this.edge(mark, way, index));
      const fade = 1 - Math.max(0, edges.at(-1).share - 0.5) * 2;
      sheets.forEach(([from, to, color, share]) => {
        ctx.fillStyle = color;
        ctx.globalAlpha = opacity * share * fade;
        WaterWall.sheet(ctx, edges, from, to);
      });
      this.crown(ctx, edges, fade);
      this.spray(ctx, edges, fade);
    }
    ctx.restore();
  }

  crown(ctx, edges, fade) {
    ctx.fillStyle = foam;
    ctx.globalAlpha = 0.5 * fade;
    ctx.beginPath();
    edges.slice(1).forEach(({ top, tall }, index) => {
      for (const part of [0, 0.5]) {
        const x = edges[index].top.x + (top.x - edges[index].top.x) * part;
        const y = edges[index].top.y + (top.y - edges[index].top.y) * part;
        const size = Math.max(0.5, (tall / high) * (5.5 + 2.5 * Math.sin(index * 3.7 + part * 9)));
        ctx.moveTo(x + size, y);
        ctx.arc(x, y, size, 0, Math.PI * 2);
      }
    });
    ctx.fill();
  }

  spray(ctx, edges, fade) {
    const count = Math.round(beads * Smoothness.look.sparks);
    ctx.fillStyle = foam;
    edges.forEach(({ top, share }, index) => {
      for (let bead = 0; bead < count; bead++) {
        const wild = Math.sin(index * 5.1 + bead * 2.7);
        ctx.globalAlpha = 0.8 * fade * (1 - share);
        ctx.beginPath();
        ctx.arc(top.x + wild * 16, top.y - 8 - share * 26 * (1 + wild) + share ** 2 * 40, 2.6 + wild, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
}
