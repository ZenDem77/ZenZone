import { BEASTS } from '../../data/beasts.js';
import { BeastRenderer } from '../../render/BeastRenderer.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { BeastMarks } from './BeastMarks.js';
import { Ribbon } from './Ribbon.js';
import { UltimateArt } from './UltimateArt.js';

const BEHIND = 420;

export class HuntArt extends UltimateArt {
  constructor(ultimate) {
    super(ultimate);
    const { seed, herd, dust } = this.settings.art;
    const random = new SeededRandom(seed + 1);
    const { width, length } = this.settings;
    this.herd = Array.from({ length: herd }, (_, index) => ({ at: (index / herd) * 0.62, side: random.range(-0.48, 0.48) * width, size: random.range(0.8, 1.3), stride: random.range(0, 60), sway: random.range(-14, 14) }));
    this.herd.sort((a, b) => a.side - b.side);
    this.dust = Array.from({ length: dust }, () => ({ along: random.range(0, length), side: random.range(-0.6, 0.6) * width, size: random.range(20, 54), rise: random.range(10, 46) }));
    this.tracks = Array.from({ length: 34 }, (_, index) => ({ along: (index / 34) * length + random.range(-12, 12), side: random.range(-0.46, 0.46) * width, turn: random.range(-0.3, 0.3) }));
  }

  traceMark(ctx, size) {
    BeastMarks.wolf(ctx, size * 1.05);
  }

  inLane(ctx, draw) {
    const { origin, angle } = this.ultimate;
    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.rotate(angle);
    draw();
    ctx.restore();
  }

  renderTracks(ctx, reach, opacity) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = this.colors.deep;
    this.tracks.filter(({ along }) => along < reach).forEach(({ along, side, turn }) => {
      ctx.save();
      ctx.translate(along, side);
      ctx.rotate(Math.PI / 2 + turn);
      ctx.beginPath();
      BeastMarks.paw(ctx, 13);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  renderGround(ctx, share) {
    this.inLane(ctx, () => this.renderTracks(ctx, this.settings.length * share, 0.7));
  }

  renderWolf(ctx, x, y, unit, stride, opacity) {
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    BeastRenderer.draw(ctx, BEASTS.wolf.look, unit, { stride });
    ctx.restore();
  }

  renderStrikes(ctx, share) {
    const { run, unit } = this.settings.art;
    const { length } = this.settings;
    this.inLane(ctx, () => {
      this.herd.forEach(({ at, side, size, stride, sway }) => {
        const t = (share - at) / run;
        if (t <= 0 || t >= 1) return;
        const x = -BEHIND + (length + BEHIND * 2) * t;
        const y = side + Math.sin(t * 9) * sway;
        const fade = Math.min(1, t * 6, (1 - t) * 6);
        Ribbon.line(ctx, { x: x - 210, y }, { x: x - 20, y }, { width: 20 * size, colors: this.colors, opacity: fade * 0.75 });
        this.renderWolf(ctx, x, y, unit * size, stride + x, fade);
      });
    });
  }

  renderFinish(ctx, age) {
    const { burstLife, alpha } = this.settings.art;
    const { length, width } = this.settings;
    const t = Easing.clamp01(age / burstLife);
    if (t >= 1) return;
    const out = Easing.out(t);
    this.inLane(ctx, () => {
      this.renderTracks(ctx, length, 1 - t);
      for (const [color, wide] of [[this.colors.deep, 1.25], [this.colors.mid, 0.85], [this.colors.core, 0.4]]) {
        ctx.fillStyle = color;
        ctx.globalAlpha = (1 - t) ** 1.5;
        ctx.beginPath();
        ctx.moveTo(-40, 0);
        ctx.quadraticCurveTo(length * 0.6, -width * 0.62 * wide * (1 - out * 0.7), length * 1.15, 0);
        ctx.quadraticCurveTo(length * 0.6, width * 0.62 * wide * (1 - out * 0.7), -40, 0);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      this.renderWolf(ctx, length * (0.56 + 0.4 * out), 0, alpha, 40, Math.min(1, (1 - t) * 2.2));
      ctx.fillStyle = this.colors.mid;
      this.dust.forEach(({ along, side, size, rise }) => {
        ctx.globalAlpha = 0.5 * (1 - t);
        ctx.beginPath();
        ctx.arc(along + out * 60, side * (1 + out * 0.8) - rise * out, size * (0.4 + out * 0.8), 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }
}
