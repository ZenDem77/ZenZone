import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { YORI, YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_LOOK, YORI_POSES, YORI_WHEEL_LOOK } from '../../data/yori/look.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { BladeArt } from './BladeArt.js';
import { FistArt } from './FistArt.js';

const TAU = Math.PI * 2;
const BEHIND = -0.5;

export class YoriArt {
  static ink(ctx, fill, width = 0.07) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = YORI_LOOK.ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  static band(ctx, color, width) {
    ctx.strokeStyle = YORI_LOOK.ink;
    ctx.lineWidth = width + 0.09;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  static within(ctx, boss, { x, y }, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(boss.radius, boss.radius);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    draw();
    ctx.restore();
  }

  static under(ctx, boss, body) {
    const { radius, kit, figure, angle } = boss;
    GlowDisc.render(ctx, body.x, body.y, radius * 2.1, kit.colors.glow, 0.26);
    YoriArt.within(ctx, boss, body, () => {
      YoriArt.back(ctx, boss);
      YoriArt.scarf(ctx, figure.cloth.scarf, Math.max(-1, Math.min(1, -Math.cos(angle) * 4)));
      YoriArt.coat(ctx, figure.cloth.hem);
      YoriArt.peak(ctx, figure.cloth.hood);
      YoriArt.hands(ctx, boss, (hand) => hand.y < BEHIND);
    });
  }

  static over(ctx, boss, body) {
    YoriArt.within(ctx, boss, body, () => {
      YoriArt.hood(ctx);
      YoriArt.collar(ctx);
      YoriArt.plates(ctx);
      if (boss.surge) YoriArt.rising(ctx, boss);
      if (boss.wheeling) YoriArt.wheel(ctx, boss);
      YoriArt.hands(ctx, boss, (hand) => hand.y >= BEHIND);
    });
  }

  static back(ctx, { stowed, time }) {
    const { slots, slot: { away, size, spread } } = YORI_LOOK;
    const sway = Math.sin(time * 1.3) * 0.025;
    slots.slice(0, stowed).forEach((angle, index) => {
      ctx.save();
      ctx.translate(0, -0.08);
      ctx.rotate(angle + sway * (index < 2 ? -1 : 1));
      ctx.translate(away, 0);
      ctx.scale(size, index < 2 ? size : -size);
      ctx.rotate(-spread);
      BladeArt.blade(ctx, YORI_VIEW.edge, 0.05);
      ctx.restore();
    });
  }

  static scarf(ctx, { x, y }, side) {
    const { crimson, crimsonLight } = YORI_LOOK;
    [[2.35, 0.5, crimson], [1.95, 0.95, crimsonLight]].forEach(([reach, low, color]) => {
      ctx.beginPath();
      ctx.moveTo(side * 0.4, 0.62);
      ctx.bezierCurveTo(side * 1.1 + x * 0.3, 0.35 + y * 0.3, side * 1.5 + x * 0.8, low + 0.45 + y * 0.6, side * reach + x * 1.3, low + y * 1.2);
      YoriArt.band(ctx, color, 0.17);
    });
  }

  static coat(ctx, { x, y }) {
    const { coat, coatShade, coatEdge, crimson } = YORI_LOOK;
    const low = 1.5 + y * 0.3;
    [[1.3, 0, coatShade, 0.13], [1.06, 0.02, coat, 0]].forEach(([wide, rise, color, drop]) => {
      ctx.beginPath();
      ctx.moveTo(-0.92 * wide, 0.05);
      ctx.quadraticCurveTo(-1.12 * wide, 0.7, -0.96 * wide + x, low - rise + drop);
      ctx.lineTo(-0.5 * wide + x, low - 0.13 + drop);
      ctx.lineTo(x, low + 0.1 + drop);
      ctx.lineTo(0.5 * wide + x, low - 0.13 + drop);
      ctx.lineTo(0.96 * wide + x, low - rise + drop);
      ctx.quadraticCurveTo(1.12 * wide, 0.7, 0.92 * wide, 0.05);
      ctx.closePath();
      YoriArt.ink(ctx, color);
    });
    ctx.beginPath();
    ctx.moveTo(-0.17, 0.9);
    ctx.lineTo(-0.27 + x, low - 0.02);
    ctx.lineTo(x, low + 0.1);
    ctx.lineTo(0.27 + x, low - 0.02);
    ctx.lineTo(0.17, 0.9);
    ctx.closePath();
    YoriArt.ink(ctx, crimson, 0.045);
    ctx.strokeStyle = coatEdge;
    ctx.lineWidth = 0.045;
    [-0.68, 0.68].forEach((fold) => {
      ctx.beginPath();
      ctx.moveTo(fold, 1);
      ctx.quadraticCurveTo(fold * 1.08 + x * 0.5, 1.2, fold * 1.04 + x, low - 0.1);
      ctx.stroke();
    });
  }

  static peak(ctx, { x, y }) {
    ctx.beginPath();
    ctx.moveTo(-0.56, -0.8);
    ctx.quadraticCurveTo(-0.2 + x * 0.4, -1.1, 0.08 + x, -1.3 + y * 0.6);
    ctx.quadraticCurveTo(0.3 + x * 0.4, -1.06, 0.56, -0.8);
    ctx.closePath();
    YoriArt.ink(ctx, YORI_LOOK.hood);
  }

  static hood(ctx) {
    const { hoodLight, hoodShade } = YORI_LOOK;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.8, 0.84, 0, 0, TAU);
    ctx.fillStyle = hoodShade;
    ctx.fill();
    ctx.strokeStyle = hoodLight;
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.ellipse(0, 0.02, 0.82, 0.86, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
  }

  static collar(ctx) {
    const { crimson, crimsonLight } = YORI_LOOK;
    ctx.beginPath();
    ctx.moveTo(-0.84, 0.5);
    ctx.quadraticCurveTo(0, 1.08, 0.84, 0.5);
    ctx.quadraticCurveTo(0.74, 1.1, 0, 1.16);
    ctx.quadraticCurveTo(-0.74, 1.1, -0.84, 0.5);
    ctx.closePath();
    YoriArt.ink(ctx, crimson, 0.06);
    ctx.beginPath();
    ctx.moveTo(-0.6, 0.84);
    ctx.quadraticCurveTo(0, 1.12, 0.6, 0.84);
    ctx.strokeStyle = crimsonLight;
    ctx.lineWidth = 0.05;
    ctx.stroke();
  }

  static plates(ctx) {
    const { plate, plateLight } = YORI_LOOK;
    [-1, 1].forEach((side) => {
      [0.24, 0].forEach((drop) => {
        ctx.beginPath();
        ctx.moveTo(side * 0.76, 0.2 + drop);
        ctx.quadraticCurveTo(side * 1.12, 0.06 + drop, side * 1.34, 0.42 + drop);
        ctx.lineTo(side * 1.2, 0.62 + drop);
        ctx.quadraticCurveTo(side * 0.98, 0.5 + drop, side * 0.74, 0.56 + drop);
        ctx.closePath();
        YoriArt.ink(ctx, plate, 0.06);
        ctx.beginPath();
        ctx.moveTo(side * 0.84, 0.25 + drop);
        ctx.quadraticCurveTo(side * 1.1, 0.16 + drop, side * 1.26, 0.43 + drop);
        ctx.strokeStyle = plateLight;
        ctx.lineWidth = 0.045;
        ctx.stroke();
      });
    });
  }

  static hands(ctx, boss, wanted) {
    const { figure: { hands }, inHand } = boss;
    hands.forEach((hand, index) => {
      if (!wanted(hand)) return;
      if (inHand.includes(index)) YoriArt.heldBlade(ctx, boss, hand, index);
      if (!index && boss.state === 'windup' && boss.moveId === 'needles') YoriArt.knives(ctx, hand, boss.angle);
      YoriArt.hand(ctx, hand, boss.angle);
    });
  }

  static heldBlade(ctx, boss, { x, y }, index) {
    const { angle, arrival, moveId, state } = boss;
    const turn = arrival ? 0.5 : state === 'windup' && moveId === 'anchor' ? Math.PI / 2 : angle + (index ? 0.9 : -0.9);
    ctx.save();
    ctx.translate(x, y);
    BladeArt.pair(ctx, YORI_LOOK.held, turn, YORI_VIEW.edge, 0.055);
    ctx.restore();
  }

  static knives(ctx, { x, y }, angle) {
    [-0.3, 0, 0.3].forEach((spread) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + spread);
      ctx.translate(0.45, 0);
      BladeArt.knife(ctx, 0.3);
      ctx.restore();
    });
  }

  static hand(ctx, { x, y, open, tail }, angle) {
    const { glove, gloveShade, crimson, ink, hand } = YORI_LOOK;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + tail.x) / 2, (y + tail.y) / 2 + 0.2, tail.x - (x - tail.x) * 0.3, tail.y + 0.42);
    YoriArt.band(ctx, crimson, 0.075);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (Math.cos(angle) < 0) ctx.scale(1, -1);
    if (open > 0.5) FistArt.open(ctx, hand * 1.15);
    else FistArt.closed(ctx, hand);
    YoriArt.ink(ctx, glove);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = gloveShade;
    ctx.fillRect(-hand * 1.1, -hand, hand, hand * 2);
    ctx.fillStyle = crimson;
    ctx.fillRect(-hand * 0.24, -hand, hand * 0.17, hand * 2);
    ctx.restore();
    if (open <= 0.5) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.04;
      [-0.31, 0, 0.31].forEach((at) => {
        ctx.beginPath();
        ctx.moveTo(hand * 0.4, at * hand);
        ctx.lineTo(hand * 0.78, at * hand);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  static rising(ctx, { angle, surge: { progress }, time }) {
    const { away, low, size } = YORI_LOOK.rising;
    ctx.save();
    ctx.translate(Math.cos(angle) < 0 ? -away : away, low);
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.55, 0.2, 0, 0, TAU);
    ctx.fillStyle = YORI_LOOK.ink;
    ctx.fill();
    ctx.beginPath();
    ctx.rect(-2, -4, 4, 4);
    ctx.clip();
    ctx.globalAlpha *= 0.5 + 0.5 * progress;
    ctx.translate(Math.sin(time * 40) * 0.02, size * (1 - progress));
    ctx.rotate(-Math.PI / 2);
    ctx.scale(size, size);
    BladeArt.blade(ctx, CONFIG.theme.telegraph.blue, 0.06);
    ctx.restore();
  }

  static wheel(ctx, boss) {
    const { state, time, windupStartedAt, hitAt, figure: { blow }, radius } = boss;
    const count = boss.onBack;
    const ready = state === 'windup' ? Easing.clamp01((time - windupStartedAt) / (hitAt - windupStartedAt)) : 1;
    const spun = state === 'windup' ? 0 : Easing.clamp01(1 - (blow.until - time) / YORI_POSES.blows.wheel.time);
    const reach = state === 'windup' ? 0.6 + 0.9 * Easing.out(ready) : 1.5 + (YORI.moves.wheel.radius / radius - 2.7) * Math.sin(Math.PI * Math.min(1, spun * 1.1));
    const turn = (state === 'windup' ? ready * 0.9 : 0.9 + spun * Math.PI * 2.6) * (Math.cos(boss.angle) < 0 ? -1 : 1);
    if (state !== 'windup') YoriArt.steel(ctx, reach + 0.6, turn, spun, YORI.moves.wheel.radius / radius);
    for (let index = 0; index < count; index++) {
      const angle = turn + (index / count) * TAU;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(reach, 0);
      ctx.scale(1.15, 1.15);
      BladeArt.blade(ctx, state === 'windup' ? YORI_VIEW.edge : CONFIG.theme.telegraph.red, 0.06);
      ctx.restore();
    }
  }

  static steel(ctx, reach, turn, spun, most) {
    const { red } = CONFIG.theme.telegraph;
    const left = 1 - Easing.in(spun);
    const outer = Math.min(reach, most);
    [[red, 0.62, 0.55], [YORI_VIEW.ironShine, 0.34, 0.7], [YORI_VIEW.edge, 0.12, 0.95]].forEach(([color, width, opacity]) => {
      ctx.save();
      ctx.globalAlpha *= opacity * left;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.1, outer - width / 2), 0, TAU);
      ctx.stroke();
      ctx.restore();
    });
    YORI_WHEEL_LOOK.wind.forEach((share, index) => {
      ctx.save();
      ctx.globalAlpha *= 0.6 * left;
      ctx.strokeStyle = YORI_VIEW.edge;
      ctx.lineWidth = 0.06;
      ctx.beginPath();
      for (let part = 0; part < 3; part++) {
        const at = turn * (1 + index * 0.3) + index * 0.7 + (part / 3) * TAU;
        const far = most * share * (0.5 + 0.5 * Easing.out(spun));
        ctx.moveTo(Math.cos(at) * far, Math.sin(at) * far);
        ctx.arc(0, 0, far, at, at + 1.1);
      }
      ctx.stroke();
      ctx.restore();
    });
  }

  static aroundSpot({ x, y, radius }, angle) {
    const reach = radius * YORI_LOOK.ring;
    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach };
  }

  static arriving(ctx, { arrival, figure, radius }) {
    if (!arrival || arrival.share <= 0 || arrival.share >= 1) return;
    const { from, share, turns } = arrival;
    const hand = figure.spot(0);
    const left = (1 - share) ** 1.7;
    ctx.save();
    ctx.translate(hand.x + from.x * left, hand.y + from.y * left - Math.sin(share * Math.PI) * radius * 0.8);
    const turn = 0.5 - left * turns * TAU;
    BladeArt.smear(ctx, radius * YORI_LOOK.held, turn, YORI_VIEW.edge, left);
    BladeArt.pair(ctx, radius * YORI_LOOK.held, turn, YORI_VIEW.edge, 0.055);
    ctx.restore();
  }

  static arrow(ctx, { x, y, radius }, { left, right, top, bottom }) {
    if (x > left - radius && x < right + radius && y > top - radius && y < bottom + radius) return;
    const { inset, size } = YORI_VIEW.arrow;
    const spot = { x: Math.max(left + inset, Math.min(right - inset, x)), y: Math.max(top + inset, Math.min(bottom - inset, y)) };
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.rotate(Math.atan2(y - spot.y, x - spot.x));
    ctx.beginPath();
    [[size, 0], [-size * 0.7, size * 0.8], [-size * 0.3, 0], [-size * 0.7, -size * 0.8]].forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = CONFIG.theme.telegraphOutline.color;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = CONFIG.theme.telegraph.gold;
    ctx.fill();
    ctx.restore();
  }

  static signs(ctx, { gauge, time }, x, y) {
    const { size, gap, drop } = YORI_VIEW.signs;
    for (let index = 0; index < gauge.count; index++) {
      const whole = index < gauge.left;
      const breaking = !whole && index === gauge.left ? Math.max(0, 1 - (time - gauge.gainedAt) / 0.4) : 0;
      ctx.save();
      ctx.translate(x + (index - (gauge.count - 1) / 2) * gap - size * 0.45, y + drop);
      ctx.scale(size * (1 + breaking * 0.5), size * (1 + breaking * 0.5));
      BladeArt.sign(ctx, whole || breaking > 0);
      ctx.restore();
    }
  }
}
