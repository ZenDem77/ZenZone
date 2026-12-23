import { CONFIG } from '../../data/config.js';
import { Comfort } from '../../systems/Comfort.js';
import { InkContext } from '../../render/InkContext.js';
import { SeededRandom } from '../../render/SeededRandom.js';

export class ImpactFrames {
  static get settings() {
    return CONFIG.ultimate.impact;
  }

  static get duration() {
    return ImpactFrames.settings.frames.reduce((sum, { hold }) => sum + hold, 0);
  }

  static starts() {
    let at = 0;
    return ImpactFrames.settings.frames.map(({ hold }) => {
      const start = at;
      at += hold;
      return start;
    });
  }

  static indexAt(time) {
    return Math.max(0, ImpactFrames.starts().findLastIndex((start) => time >= start));
  }

  static toneOf(frame) {
    return Comfort.reduceFlashes ? 'dark' : frame.tone;
  }

  static render(ctx, index, art, renderFigure) {
    const frame = ImpactFrames.settings.frames[index];
    const { colors } = art;
    const { width, height } = CONFIG.canvas;
    const pale = ImpactFrames.toneOf(frame) === 'pale';
    const paper = pale ? colors.paper : colors.dark;
    const ink = pale ? colors.ink : colors.core;
    const random = new SeededRandom(art.settings.art.seed + index * 17);
    ctx.save();
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    if (frame.figure) ImpactFrames.renderFigure(ctx, frame, { paper, ink, halo: pale ? colors.mid : colors.deep }, random, renderFigure);
    ctx.translate(width * frame.x, height * frame.y);
    if (frame.spikes) ImpactFrames.renderSpikes(ctx, frame.spikes, ink, random);
    if (frame.lines) ImpactFrames.renderLines(ctx, frame.lines, pale ? colors.mid : colors.deep, random);
    if (frame.beams) ImpactFrames.renderBeams(ctx, frame.beams, colors, pale, art);
    if (frame.mark) ImpactFrames.renderMark(ctx, frame.mark * height, frame.turn ?? 0, pale ? colors.ink : colors.core, pale ? colors.mid : colors.deep, art);
    ctx.restore();
  }

  static renderFigure(ctx, frame, { paper, ink, halo }, random, renderFigure) {
    const { smear, dash, blur } = ImpactFrames.settings;
    const inked = (color, dx, dy, opacity) => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.globalAlpha = opacity;
      ctx.setLineDash(dash.map((length) => length * random.range(0.7, 1.3)));
      renderFigure(InkContext.wrap(ctx, { paper, ink: color }), frame.zoom ?? 1);
      ctx.restore();
    };
    ctx.save();
    ctx.shadowColor = halo;
    ctx.shadowBlur = blur;
    inked(halo, random.range(-smear, smear), random.range(-smear, smear), 0.7);
    ctx.restore();
    inked(ink, 0, 0, 1);
  }

  static renderSpikes(ctx, { near, width }, ink, random) {
    const { spikeReach, spikeAngles } = ImpactFrames.settings;
    ctx.fillStyle = ink;
    for (const base of spikeAngles) {
      for (const [offset, scale] of [[0, 1], [0.035, 0.25]]) {
        const angle = base + offset + random.range(-0.03, 0.03);
        const half = width * scale * 0.5;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(dx * near, dy * near);
        ctx.lineTo(dx * spikeReach - dy * half, dy * spikeReach + dx * half);
        ctx.lineTo(dx * spikeReach + dy * half, dy * spikeReach - dx * half);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  static renderLines(ctx, { count, near }, color, random) {
    const { spikeReach } = ImpactFrames.settings;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let index = 0; index < count; index++) {
      const angle = ((index + random.range(-0.4, 0.4)) / count) * Math.PI * 2;
      const half = random.range(0.004, 0.016);
      const start = near * random.range(0.8, 1.5);
      ctx.moveTo(Math.cos(angle) * start, Math.sin(angle) * start);
      ctx.lineTo(Math.cos(angle - half) * spikeReach, Math.sin(angle - half) * spikeReach);
      ctx.lineTo(Math.cos(angle + half) * spikeReach, Math.sin(angle + half) * spikeReach);
      ctx.closePath();
    }
    ctx.fill();
  }

  static renderBeams(ctx, width, colors, pale, art) {
    const { spikeReach } = ImpactFrames.settings;
    const layers = pale ? [[colors.mid, 1.35, 0.8], [colors.ink, 1, 1]] : [[colors.deep, 2.1, 0.35], [colors.deep, 1.55, 0.6], [colors.mid, 1.2, 1], [colors.core, 0.85, 1]];
    for (const [color, scale, opacity] of layers) {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      art.traceBeams(ctx, spikeReach, width * scale);
      ctx.fill();
      ctx.restore();
    }
  }

  static renderMark(ctx, size, turn, color, halo, art) {
    ctx.save();
    ctx.rotate(turn);
    ctx.shadowColor = halo;
    ctx.shadowBlur = ImpactFrames.settings.blur;
    ctx.fillStyle = color;
    ctx.beginPath();
    art.traceMark(ctx, size);
    ctx.fill();
    ctx.restore();
  }
}
