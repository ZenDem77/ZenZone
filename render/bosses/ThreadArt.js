import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_CRESCENT, YORI_DUST, YORI_LATER, YORI_LOOK, YORI_PULSE, YORI_ROADS_LOOK, YORI_ROOTS } from '../../data/yori/look.js';
import { GlowDisc } from '../../effects/GlowDisc.js';

const TAU = Math.PI * 2;

export class ThreadArt {
  static strokes(ctx, layers) {
    layers.forEach(([color, width, opacity]) => {
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    });
  }

  static ground(ctx, blade, hand, { first = true, next = false } = {}) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (blade.stage === 'stuck') ThreadArt.slack(ctx, blade, hand, next);
    else ThreadArt.lane(ctx, blade, hand, first ? 1 : ThreadArt.later(blade));
    ctx.restore();
  }

  static later(blade) {
    const { share, clear, fade } = YORI_LATER;
    const reach = blade.goal ? blade.timeToReach(blade.goal) : Infinity;
    const soon = Number.isFinite(reach) ? reach : blade.left;
    return share + (1 - share) * Easing.clamp01((clear + fade - soon) / fade);
  }

  static slack(ctx, { x, y, stageAge }, hand, next) {
    const { thread, edge, slack } = YORI_VIEW;
    const { next: lit } = YORI_ROADS_LOOK;
    if (next) GlowDisc.render(ctx, x, y - 30, 80, edge, lit.glow * (0.7 + 0.3 * Math.sin(stageAge * lit.rate)));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + hand.x) / 2, (y + hand.y) / 2 + thread.sag * (next ? 0.3 : 1), hand.x, hand.y);
    ThreadArt.strokes(ctx, [[edge, next ? lit.width : thread.slack, next ? lit.thread : slack]]);
  }

  static lane(ctx, blade, hand, share) {
    const { path, stage, stageAge, poise, tightFor, traveled, radius, color, coming } = blade;
    const { lane, thread, edge, ink } = YORI_VIEW;
    const ready = stage === 'poised' ? stageAge / poise : stage === 'tight' ? stageAge / tightFor : 1;
    const wide = radius * 2;
    path.trace(ctx, traveled);
    ThreadArt.strokes(ctx, [[ink, wide + lane.line * 2, lane.opacity * share], [color, wide, (lane.opacity + 0.16 * ready) * share]]);
    if (!coming) {
      ThreadArt.strokes(ctx, [[color, lane.line, lane.edge]]);
      return;
    }
    ctx.lineTo(hand.x, hand.y);
    ThreadArt.strokes(ctx, [[ink, thread.tight + 4, 0.6 * share], [edge, thread.tight, 0.95 * share]]);
    if (stage === 'tight') ThreadArt.pulse(ctx, path, stageAge, share);
  }

  static pulse(ctx, path, age, share) {
    const { long, time, width } = YORI_PULSE;
    const head = ((age / time) % 1) * (path.length + long);
    path.trace(ctx, Math.max(0, head - long), head);
    ThreadArt.strokes(ctx, [[CONFIG.theme.telegraph.gold, width, 0.75 * share], [YORI_VIEW.edge, width * 0.5, share]]);
  }

  static dust(ctx, { path, traveled, stage, stageAge }) {
    const { long, step, size: [least, most], opacity, fade, color } = YORI_DUST;
    const settled = stage === 'stuck';
    if (settled && stageAge >= fade) return;
    const head = settled ? path.length : traveled;
    ctx.save();
    ctx.fillStyle = color;
    for (let at = Math.ceil((head - long) / step) * step; at < head - step; at += step) {
      if (at < 0) continue;
      const behind = Math.min(1, (head - at) / long + (settled ? stageAge / fade : 0));
      const spot = path.at(at);
      const side = (at / step) % 2 ? 1 : -1;
      const jitter = Math.abs(Math.sin(at * 12.9));
      const away = side * (2 + 17 * behind) * (0.3 + jitter);
      const size = (least + (most - least) * behind) * (0.6 + 0.6 * jitter);
      ctx.globalAlpha = opacity * (1 - behind) * (settled ? 1 - stageAge / fade : 1);
      ctx.beginPath();
      ctx.ellipse(spot.x - Math.sin(spot.angle) * away, spot.y + Math.cos(spot.angle) * away - behind * 9, size * 1.7, size, spot.angle, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  static crescent(ctx, { path, traveled, stage, stageAge }) {
    const { long, parts, width, fade } = YORI_CRESCENT;
    const settled = stage === 'stuck';
    const left = settled ? 1 - stageAge / fade : 1;
    if (left <= 0) return;
    const head = settled ? path.length : traveled;
    const tail = Math.max(0, head - long);
    const spots = Array.from({ length: parts + 1 }, (_, index) => path.at(tail + ((head - tail) * index) / parts));
    const swell = (index) => Math.sin((index / parts) ** 1.5 * Math.PI) * width * 0.5 * left;
    ctx.save();
    for (const [color, share, opacity] of [[CONFIG.theme.telegraph.red, 1, 0.6], [YORI_VIEW.edge, 0.35, 0.8]]) {
      ctx.globalAlpha = opacity * left;
      ctx.fillStyle = color;
      ctx.beginPath();
      spots.forEach(({ x, y, angle }, index) => ctx.lineTo(x - Math.sin(angle) * swell(index) * share, y + Math.cos(angle) * swell(index) * share));
      [...spots].reverse().forEach(({ x, y, angle }, back) => ctx.lineTo(x + Math.sin(angle) * swell(parts - back) * share, y - Math.cos(angle) * swell(parts - back) * share));
      ctx.fill();
    }
    ctx.restore();
  }

  static night(ctx, { x, y }, share) {
    if (share <= 0) return;
    const { dark, opacity, reach } = YORI_ROADS_LOOK;
    ctx.save();
    ctx.globalAlpha = opacity * share;
    ctx.fillStyle = dark;
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    ctx.restore();
  }

  static web(ctx, blades) {
    const { width, opacity, sag } = YORI_ROADS_LOOK.web;
    const standing = blades.filter(({ stage }) => stage === 'stuck');
    if (standing.length < 2) return;
    ctx.save();
    ctx.beginPath();
    standing.forEach((from, index) => {
      const to = standing[(index + 1) % standing.length];
      if (standing.length === 2 && index) return;
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + sag, to.x, to.y);
    });
    ThreadArt.strokes(ctx, [[YORI_VIEW.edge, width, opacity]]);
    ctx.restore();
  }

  static roots(ctx, { x, y, angle, radius, surge: { progress }, time }) {
    const { lines, parts, spread, width, pulse } = YORI_ROOTS;
    const { away, low } = YORI_LOOK.rising;
    const blue = CONFIG.theme.telegraph.blue;
    const from = { x, y: y + radius * 1.25 };
    const to = { x: x + (Math.cos(angle) < 0 ? -away : away) * radius, y: y + (low + 0.3) * radius };
    const grown = Easing.out(Easing.clamp01(progress * 3));
    GlowDisc.render(ctx, to.x, to.y, radius * (1 + progress), blue, 0.35 + 0.35 * progress);
    ctx.save();
    ctx.lineJoin = 'round';
    for (let line = 0; line < lines; line++) {
      const bend = (line - (lines - 1) / 2) * spread;
      const spot = (share) => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share + Math.sin(share * Math.PI) * bend + Math.sin(share * 21 + line * 2) * 5 });
      ctx.beginPath();
      for (let index = 0; index <= parts; index++) {
        const { x: px, y: py } = spot((index / parts) * grown);
        ctx.lineTo(px, py);
      }
      ThreadArt.strokes(ctx, [[YORI_VIEW.ink, width + 4, 0.6], [blue, width, 0.95]]);
      const { x: lx, y: ly } = spot(((time / pulse + line / lines) % 1) * grown);
      GlowDisc.render(ctx, lx, ly, 15, '#ffffff', 0.9);
    }
    ctx.restore();
  }
}
