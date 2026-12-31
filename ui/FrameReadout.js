import { CONFIG } from '../data/config.js';
import { FRAME_RATE } from '../data/frameRate.js';
import { FrameRate } from '../systems/FrameRate.js';
import { ScreenFit } from '../systems/ScreenFit.js';

const { readout: LOOK, meter: METER } = FRAME_RATE;

export class FrameReadout {
  static wanted = false;

  constructor(meter) {
    this.meter = meter;
    this.lines = [];
    this.age = Infinity;
    this.color = LOOK.color;
  }

  static get settings() {
    return { frameReadout: FrameReadout.wanted };
  }

  static apply({ frameReadout = false } = {}) {
    FrameReadout.wanted = frameReadout;
  }

  static toggle() {
    FrameReadout.wanted = !FrameReadout.wanted;
  }

  static shade(rate, goal) {
    if (rate >= goal * 0.92) return LOOK.good;
    return rate >= goal * 0.7 ? LOOK.fair : LOOK.poor;
  }

  refresh() {
    const now = this.meter.summary();
    if (!now) return;
    const { reachable, target, refresh } = FrameRate;
    this.color = FrameReadout.shade(now.fps, reachable);
    this.lines = [
      `${Math.round(now.fps)} FPS of ${Number.isFinite(target) ? Math.round(target) : 'no cap'} (screen ${Math.round(refresh)})`,
      `average ${Math.round(now.average)}, 1% low ${Math.round(now.low)}`,
      `${now.frameMs.toFixed(1)} ms per frame, ${now.workMs.toFixed(1)} ms work`,
      `${now.spikes} long frames, worst ${Math.round(now.worstMs)} ms${now.memory ? `, ${Math.round(now.memory)} MB` : ''}`,
    ];
  }

  render(ctx, gap) {
    this.age += gap;
    if (this.age >= METER.recent) {
      this.age = 0;
      this.refresh();
    }
    if (this.lines.length === 0) return;
    const height = this.lines.length * LOOK.line + LOOK.padding * 2;
    const x = ScreenFit.edge + LOOK.x;
    const y = CONFIG.canvas.height - LOOK.bottom - height;
    ctx.save();
    ctx.fillStyle = LOOK.back;
    ctx.fillRect(x, y, LOOK.width, height);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `bold ${LOOK.size}px ${CONFIG.theme.font}`;
    this.lines.forEach((line, index) => {
      ctx.fillStyle = index === 0 ? this.color : LOOK.color;
      ctx.fillText(line, x + LOOK.padding, y + LOOK.padding + index * LOOK.line, LOOK.width - LOOK.padding * 2);
    });
    ctx.restore();
  }
}
