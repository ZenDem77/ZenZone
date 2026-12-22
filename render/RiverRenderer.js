import { CONFIG } from '../data/config.js';

export class RiverRenderer {
  constructor(river, random, map) {
    this.river = river;
    this.map = map;
    const { streaks } = this.settings;
    this.streaks = Array.from({ length: Math.round(river.length / streaks.spacing) }, () => ({
      s: random.range(0, river.length),
      lane: random.range(-streaks.lanes, streaks.lanes),
      length: random.range(streaks.minLength, streaks.maxLength),
      speed: random.range(streaks.minSpeed, streaks.maxSpeed),
    }));
  }

  get settings() {
    return CONFIG.landscape.river;
  }

  static inView({ x, y }, view, margin) {
    return x > view.left - margin && x < view.right + margin && y > view.top - margin && y < view.bottom + margin;
  }

  render(ctx, view, time) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.renderStreaks(ctx, view, time);
    this.renderFoam(ctx, view, time);
    ctx.restore();
    this.river.crossings.filter((crossing) => RiverRenderer.inView(crossing, view, crossing.length)).forEach((crossing) => this.renderCrossing(ctx, crossing));
  }

  renderStreaks(ctx, view, time) {
    const { streaks } = this.settings;
    ctx.strokeStyle = streaks.color;
    ctx.lineWidth = streaks.width;
    for (const streak of this.streaks) {
      const s = (streak.s + time * streak.speed) % this.river.length;
      const from = this.river.at(s);
      if (!RiverRenderer.inView(from, view, streak.length)) continue;
      const to = this.river.at(Math.min(this.river.length, s + streak.length));
      const middle = this.river.at(Math.min(this.river.length, s + streak.length / 2));
      const place = (sample) => [sample.x - sample.dy * sample.half * streak.lane, sample.y + sample.dx * sample.half * streak.lane];
      const start = place(from);
      const shift = s - from.s;
      ctx.globalAlpha = streaks.opacity * Math.sin(Math.PI * Math.min(1, ((time * streak.speed + streak.s) % streaks.cycle) / streaks.cycle));
      ctx.beginPath();
      ctx.moveTo(start[0] + from.dx * shift, start[1] + from.dy * shift);
      const bend = place(middle);
      const end = place(to);
      ctx.quadraticCurveTo(bend[0] + middle.dx * shift, bend[1] + middle.dy * shift, end[0] + to.dx * shift, end[1] + to.dy * shift);
      ctx.stroke();
    }
  }

  renderFoam(ctx, view, time) {
    const { foam } = this.settings;
    ctx.strokeStyle = foam.color;
    ctx.globalAlpha = foam.opacity;
    ctx.lineWidth = foam.width;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      let drawing = false;
      for (const sample of this.river.samples) {
        if (sample.merged || !RiverRenderer.inView(sample, view, foam.margin)) {
          drawing = false;
          continue;
        }
        const reach = (sample.half - foam.inset + Math.sin(sample.s / foam.wave - time * foam.rate + side) * foam.wobble) * side;
        const x = sample.x - sample.dy * reach;
        const y = sample.y + sample.dx * reach;
        if (drawing) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        drawing = true;
      }
    }
    ctx.stroke();
  }

  renderCrossing(ctx, { type, x, y, angle, length, width }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineJoin = 'round';
    const { palette } = this.map.lookAt({ x, y });
    if (type === 'bridge') this.renderBridge(ctx, length, width, palette);
    else this.renderStones(ctx, length, width, palette);
    ctx.restore();
  }

  renderBridge(ctx, length, width, palette) {
    const { bridge } = this.settings;
    ctx.globalAlpha = bridge.shadow;
    ctx.fillStyle = palette.tealShadow;
    ctx.fillRect(-width / 2 + 8, -length / 2 + 6, width, length - 12);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = bridge.outline;
    ctx.lineWidth = 2;
    const planks = Math.round(length / bridge.plank);
    for (let index = 0; index < planks; index++) {
      ctx.fillStyle = bridge.colors[(index * 7) % bridge.colors.length];
      ctx.beginPath();
      ctx.roundRect(-width / 2 + (index % 3), -length / 2 + index * (length / planks), width - (index % 2) * 3, length / planks - 1.5, 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = bridge.rail;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(side * (width / 2) - 4, -length / 2 - 6, 8, length + 12, 4);
      ctx.fill();
      ctx.stroke();
    }
  }

  renderStones(ctx, length, width, palette) {
    const { stones } = this.settings;
    const count = Math.round(length / stones.spacing);
    ctx.strokeStyle = palette.stoneDeep;
    ctx.lineWidth = 2;
    for (let index = 0; index < count; index++) {
      const across = -length / 2 + (index + 0.5) * (length / count);
      const along = Math.sin(index * 2.3) * width * 0.14;
      const size = stones.size * (1 + Math.sin(index * 4.1) * 0.14);
      ctx.fillStyle = palette.stoneShadow;
      ctx.beginPath();
      ctx.ellipse(along + 2, across + 3, size, size * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.stoneTop;
      ctx.beginPath();
      ctx.ellipse(along, across, size, size * 0.78, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}
