import { CONFIG } from '../../data/config.js';
import { YORI, YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_HOME_STAR, YORI_MOTION } from '../../data/yori/look.js';
import { Easing } from '../../cinematics/Easing.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { ThreadArt } from './ThreadArt.js';

const TAU = Math.PI * 2;

export class BladeArt {
  static trace(ctx) {
    ctx.beginPath();
    ctx.moveTo(-0.12, 0.1);
    ctx.quadraticCurveTo(0.28, 0.46, 0.66, 0.3);
    ctx.quadraticCurveTo(0.92, 0.18, 1, -0.16);
    ctx.quadraticCurveTo(0.8, 0.02, 0.56, 0.02);
    ctx.quadraticCurveTo(0.22, 0.02, -0.02, -0.16);
    ctx.closePath();
  }

  static blade(ctx, edge, line = 0.05) {
    const { ink, iron, ironLight, ironShine, lining } = YORI_VIEW;
    ctx.lineJoin = 'round';
    BladeArt.trace(ctx);
    ctx.strokeStyle = ink;
    ctx.lineWidth = line * 2.6;
    ctx.stroke();
    ctx.fillStyle = iron;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -0.05);
    ctx.quadraticCurveTo(0.34, 0.2, 0.66, 0.12);
    ctx.quadraticCurveTo(0.84, 0.06, 0.96, -0.08);
    ctx.quadraticCurveTo(0.78, 0.04, 0.56, 0.04);
    ctx.quadraticCurveTo(0.22, 0.04, 0, -0.12);
    ctx.fillStyle = ironLight;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0.3, 0.05);
    ctx.quadraticCurveTo(0.5, 0.1, 0.72, 0.05);
    ctx.strokeStyle = ironShine;
    ctx.lineWidth = line * 0.7;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.04, 0.07);
    ctx.quadraticCurveTo(0.32, 0.27, 0.58, 0.19);
    ctx.strokeStyle = lining;
    ctx.lineWidth = line * 0.9;
    ctx.stroke();
    const thick = line * 2.4;
    ctx.beginPath();
    ctx.moveTo(-0.12, 0.1);
    ctx.quadraticCurveTo(0.28, 0.46 + line, 0.66, 0.3 + line * 0.6);
    ctx.quadraticCurveTo(0.92, 0.18 + line * 0.4, 1, -0.16);
    ctx.quadraticCurveTo(0.9, 0.18 - thick * 0.8, 0.64, 0.3 - thick);
    ctx.quadraticCurveTo(0.3, 0.44 - thick, -0.12, 0.1);
    ctx.fillStyle = edge;
    ctx.fill();
  }

  static sign(ctx, whole) {
    ctx.lineJoin = 'round';
    BladeArt.trace(ctx);
    ctx.strokeStyle = YORI_VIEW.ink;
    ctx.lineWidth = 0.28;
    ctx.stroke();
    ctx.fillStyle = whole ? YORI_VIEW.edge : YORI_VIEW.signs.gone;
    ctx.fill();
  }

  static flying(ctx, blade) {
    const { radius, turn, stage, stageAge, poise, color, path, traveled, owner } = blade;
    if (blade.opened > 0) {
      BladeArt.homeStar(ctx, blade);
      return;
    }
    if (stage === 'stuck' || stage === 'tight') {
      if (stage === 'stuck') BladeArt.trail(ctx, blade);
      BladeArt.standing(ctx, blade);
      return;
    }
    const size = radius * YORI_VIEW.blade;
    const { x, y } = BladeArt.place(blade, owner.holdSpot(blade));
    if (stage === 'out') BladeArt.trail(ctx, blade);
    if (stage !== 'poised') BladeArt.wake(ctx, path, traveled, color);
    ctx.save();
    ctx.translate(x, y);
    GlowDisc.render(ctx, 0, 0, size * 1.5, color, 0.35);
    if (stage === 'out' && blade.moveId === 'straight') {
      const { along, across } = YORI_VIEW.thin;
      ctx.rotate(blade.angle);
      ctx.scale(along, across);
    }
    if (stage !== 'poised') BladeArt.smear(ctx, size, turn, color);
    BladeArt.pair(ctx, size, turn - (stage === 'poised' ? (stageAge / poise) ** 2 * 1.4 : 0), color);
    ctx.restore();
  }

  static homeStar(ctx, { x, y, radius, turn, stage, opened, color }) {
    const { glow, disc } = YORI_HOME_STAR;
    const grown = Easing.out(opened);
    const from = YORI.blade.radius * YORI_VIEW.standing;
    const size = from + (radius - from) * grown;
    const flying = stage === 'home';
    if (!flying) BladeArt.cracks(ctx, x, y, YORI.blade.radius, 1);
    ctx.save();
    ctx.translate(x, y);
    GlowDisc.render(ctx, 0, 0, size * 1.25, color, glow);
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, TAU);
    ctx.globalAlpha = disc.opacity;
    ctx.fillStyle = color;
    ctx.fill();
    ThreadArt.strokes(ctx, [[YORI_VIEW.ink, disc.rim + 4, 0.5 * grown], [color, disc.rim, 0.85 * grown]]);
    ctx.globalAlpha = 1;
    if (flying) BladeArt.ghosts(ctx, size, turn, color);
    BladeArt.arms(ctx, size, turn, color, { spread: grown });
    ctx.restore();
  }

  static ghosts(ctx, size, turn, color) {
    const { arms, ghosts: { count, apart, opacity } } = YORI_HOME_STAR;
    ctx.save();
    ctx.scale(size, size);
    ctx.fillStyle = color;
    for (let index = count * arms - 1; index >= 0; index--) {
      const behind = Math.floor(index / arms) + 1;
      ctx.save();
      ctx.globalAlpha = opacity * (1 - (behind - 1) / count);
      ctx.rotate(turn - behind * apart + ((index % arms) / arms) * TAU);
      BladeArt.trace(ctx);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  static arms(ctx, size, turn, edge, { spread = 1 } = {}) {
    const { arms, line, hub } = YORI_HOME_STAR;
    ctx.save();
    ctx.rotate(turn);
    ctx.scale(size, size);
    for (let index = arms - 1; index >= 0; index--) {
      ctx.save();
      ctx.rotate((index / arms) * TAU * spread);
      BladeArt.blade(ctx, edge, line);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, hub, 0, TAU);
    ctx.fillStyle = YORI_VIEW.iron;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, hub * 0.45, 0, TAU);
    ctx.fillStyle = YORI_VIEW.lining;
    ctx.fill();
    ctx.restore();
  }

  static trail(ctx, blade) {
    if (!blade.path) return;
    if (blade.moveId === 'moon') ThreadArt.crescent(ctx, blade);
    else ThreadArt.dust(ctx, blade);
  }

  static place({ x, y, stage, stageAge }, hold) {
    const share = stage === 'poised' ? 0 : stage === 'out' ? Math.min(1, stageAge / YORI_MOTION.sling) : 1;
    return { x: hold.x + (x - hold.x) * share, y: hold.y + (y - hold.y) * share };
  }

  static wake(ctx, path, traveled, color) {
    const { long, parts, width } = YORI_VIEW.wake;
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = color;
    for (let index = 0; index < parts; index++) {
      const [from, to] = [traveled - (long * index) / parts, traveled - (long * (index + 1)) / parts];
      if (to < 0) break;
      const [start, end] = [path.at(from), path.at(to)];
      const fade = 1 - index / parts;
      ctx.globalAlpha = 0.4 * fade;
      ctx.lineWidth = width * fade;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  static smear(ctx, size, turn, color, strength = 1) {
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = color;
    for (let index = 0; index < 4; index++) {
      ctx.globalAlpha = 0.5 * strength * (1 - index / 4);
      ctx.lineWidth = size * 0.3 * (1 - index / 4);
      [0, Math.PI].forEach((half) => {
        const at = turn + half - 0.1 - index * 0.3;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.82, at - 0.3, at);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  static standing(ctx, { x, y, stage, stageAge, tightFor, color, entry }) {
    const { radius } = YORI.blade;
    const ready = stage === 'tight' ? Math.min(1, stageAge / tightFor) : 0;
    const landed = stage === 'stuck' ? Math.max(0, 1 - stageAge / 0.3) : 0;
    const size = radius * YORI_VIEW.standing;
    const lean = -Math.cos(entry) * 0.32 + Math.sin(stageAge * 75) * (0.02 + 0.07 * ready) * (stage === 'tight' ? 1 : 0) + Math.sin(stageAge * 60) * landed * 0.16;
    BladeArt.cracks(ctx, x, y, radius, 1);
    if (stage === 'tight') GlowDisc.render(ctx, x, y - size * 0.45, size * 1.1, color, 0.25 + 0.35 * ready);
    BladeArt.upright(ctx, x, y + 3, size, lean, size * (0.14 - 0.14 * ready), stage === 'tight' ? color : YORI_VIEW.edge);
  }

  static upright(ctx, x, y, size, lean, sunk, edge) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - size * 2, y - size * 2, size * 4, size * 2);
    ctx.clip();
    ctx.translate(x, y + sunk);
    ctx.rotate(-Math.PI / 2 + lean);
    ctx.scale(size, size);
    BladeArt.blade(ctx, edge, 0.06);
    ctx.restore();
  }

  static cracks(ctx, x, y, radius, opacity) {
    const seed = Math.round(x * 7 + y * 13);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.6);
    ctx.globalAlpha = 0.45 * opacity;
    ctx.fillStyle = YORI_VIEW.ink;
    ctx.beginPath();
    ctx.ellipse(0, 4, radius * 0.75, radius * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.8 * opacity;
    ctx.strokeStyle = YORI_VIEW.ink;
    ctx.lineWidth = 2.5;
    for (let index = 0; index < 6; index++) {
      const angle = (index / 6) * TAU + Math.sin(seed + index * 2.3) * 0.4;
      const reach = radius * (0.9 + 0.5 * Math.abs(Math.sin(seed * 1.7 + index)));
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * radius * 0.2, Math.sin(angle) * radius * 0.2);
      ctx.lineTo(Math.cos(angle + 0.22) * reach * 0.6, Math.sin(angle + 0.22) * reach * 0.6);
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
      ctx.stroke();
    }
    ctx.restore();
  }

  static falling(ctx, { x, y, radius }, share) {
    const { from, height, size } = YORI_VIEW.fall;
    const left = Math.max(0, 1 - share);
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.45 * share;
    ctx.fillStyle = YORI_VIEW.ink;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.14 + radius * 0.26 * share, (radius * 0.14 + radius * 0.26 * share) * 0.55, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (share < from) return;
    const high = (left / (1 - from)) * height;
    ctx.save();
    ctx.translate(x, y - size - high);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = CONFIG.theme.telegraph.red;
    ctx.beginPath();
    ctx.moveTo(-size * 0.24, 0);
    ctx.lineTo(0, -size * 3.2);
    ctx.lineTo(size * 0.24, 0);
    ctx.fill();
    ctx.globalAlpha = 1;
    BladeArt.pair(ctx, size, Math.PI / 2, CONFIG.theme.telegraph.red, 0.07);
    ctx.restore();
  }

  static landed(ctx, { radius }, share) {
    ctx.save();
    BladeArt.cracks(ctx, 0, 0, radius * 0.55, 1 - share);
    ctx.globalAlpha = 0.8 * (1 - share);
    ctx.strokeStyle = YORI_VIEW.edge;
    ctx.lineWidth = 7 * (1 - share) + 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * (0.4 + 0.7 * share), radius * (0.4 + 0.7 * share) * 0.7, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  static knife(ctx, size) {
    ctx.beginPath();
    [[1, 0], [0, 0.28], [-1, 0.12], [-1, -0.12], [0, -0.28]].forEach(([x, y]) => ctx.lineTo(x * size, y * size));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = YORI_VIEW.ink;
    ctx.lineWidth = size * 0.28;
    ctx.stroke();
    ctx.fillStyle = YORI_VIEW.edge;
    ctx.fill();
    ctx.beginPath();
    [[-1, 0.12], [0, 0.28], [1, 0], [-1, 0]].forEach(([x, y]) => ctx.lineTo(x * size, y * size));
    ctx.closePath();
    ctx.fillStyle = YORI_VIEW.ironShine;
    ctx.fill();
  }

  static needle(ctx, { x, y, angle, radius }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = YORI_VIEW.edge;
    ctx.beginPath();
    [[0, -radius * 0.45], [-radius * 6, 0], [0, radius * 0.45]].forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.fill();
    ctx.globalAlpha = 1;
    BladeArt.knife(ctx, radius * 1.7);
    ctx.restore();
  }

  static pair(ctx, size, turn, edge, line = 0.08) {
    ctx.save();
    ctx.rotate(turn);
    ctx.scale(size, size);
    [0, 1].forEach((half) => {
      ctx.save();
      ctx.rotate(half * Math.PI);
      BladeArt.blade(ctx, edge, line);
      ctx.restore();
    });
    ctx.beginPath();
    ctx.arc(0, 0, 0.13, 0, TAU);
    ctx.fillStyle = YORI_VIEW.ironLight;
    ctx.fill();
    ctx.strokeStyle = YORI_VIEW.ink;
    ctx.lineWidth = line * 0.9;
    ctx.stroke();
    ctx.restore();
  }
}
