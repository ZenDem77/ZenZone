import { CONFIG } from '../../data/config.js';
import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO, POISON } from '../../data/kiyo/fight.js';
import { KiyoMaw } from './KiyoMaw.js';
import { SeededRandom } from '../SeededRandom.js';
import { Smoothness } from '../../systems/Smoothness.js';

const TAU = Math.PI * 2;
const { foam } = KIYO_BODY.colors;

export class KiyoSigns {
  static water(ctx, kiyo) {
    KiyoSigns.collar(ctx, kiyo);
    if (kiyo.script?.name === 'dive') KiyoSigns.below(ctx, kiyo);
    if (kiyo.state === 'windup') KiyoSigns[kiyo.moveId](ctx, kiyo, kiyo.windupShare);
  }

  static over(ctx, kiyo) {
    if (kiyo.state === 'windup' && kiyo.moveId === 'flick') KiyoSigns.target(ctx, kiyo, kiyo.windupShare);
    if (kiyo.state === 'windup' && kiyo.moveId === 'surge' && kiyo.surgeKind === 'breath') KiyoSigns.mist(ctx, kiyo, kiyo.windupShare);
  }

  static rings(ctx, { x, y }, sizes, opacity, width = 3, color = foam) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    sizes.forEach((size, index) => {
      ctx.globalAlpha = Math.max(0, opacity * (1 - index / (sizes.length + 1)));
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, size), 0, TAU);
      ctx.stroke();
    });
    ctx.restore();
  }

  static collar(ctx, kiyo) {
    const { skull, time } = kiyo;
    if (skull.rise < -0.8 || !kiyo.lair.lake.contains(skull)) return;
    const size = skull.radius * 1.25 + Math.sin(time * 3) * 3;
    KiyoSigns.rings(ctx, skull, [size, size + 16 + ((time * 20) % 16)], 0.4);
  }

  static strike(ctx, { skull }, share) {
    KiyoSigns.rings(ctx, skull, [110 - 60 * share, 140 - 70 * share, 170 - 80 * share], 0.55 * share, 3);
  }

  static falseStrike(ctx, { skull, time, angle }, share) {
    const side = Math.sin(time * 9) * 34;
    [-1, 1].forEach((way) => KiyoSigns.rings(ctx, { x: skull.x - Math.sin(angle) * side * way, y: skull.y + Math.cos(angle) * side * way }, [70, 92], 0.5 * Math.min(1, share * 2), 3));
  }

  static below(ctx, kiyo) {
    const random = new SeededRandom(91);
    ctx.save();
    ctx.strokeStyle = foam;
    ctx.lineWidth = 2;
    const count = Math.round(14 * Math.max(0.5, Smoothness.look.sparks));
    for (let index = 0; index < count; index++) {
      const age = (kiyo.time * 1.3 + random.next()) % 1;
      const angle = random.next() * TAU;
      const reach = random.next() * 46;
      ctx.globalAlpha = 0.8 * Math.sin(Math.PI * age);
      ctx.beginPath();
      ctx.arc(kiyo.x + Math.cos(angle) * reach, kiyo.y + Math.sin(angle) * reach - age * 10, 3 + age * 6, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  static erupt(ctx, kiyo, share) {
    KiyoMaw.below(ctx, kiyo, share);
    KiyoSigns.below(ctx, kiyo);
    KiyoSigns.rings(ctx, kiyo, [30 + 90 * share, 20 + 60 * share, 10 + 30 * share], 0.7, 4);
  }

  static burst(ctx, kiyo, share) {
    if (!kiyo.stalking) return;
    KiyoSigns.below(ctx, kiyo);
    KiyoSigns.rings(ctx, kiyo.skull, [54 + 26 * share, 82 + 40 * share, 112 + 56 * share], 0.7 * share, 4);
  }

  static tailSweep(ctx, kiyo, share) {
    const { lake } = kiyo.lair;
    const half = (KIYO.moves.tailSweep.degrees * Math.PI) / 360;
    const start = kiyo.sweepAngle - half;
    ctx.save();
    ctx.strokeStyle = foam;
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.35 * share;
    for (const reach of [0.45, 0.65, 0.85]) {
      ctx.beginPath();
      ctx.arc(lake.x, lake.y, lake.minRadius * reach, start, start + half * 2 * share);
      ctx.stroke();
    }
    ctx.restore();
  }

  static coil(ctx, kiyo, share) {
    const size = KIYO.moves[kiyo.moveId].ring[0] * (1 - 0.42 * share);
    KiyoSigns.rings(ctx, kiyo.mark, kiyo.doubled ? [size, size + 46, size + 58] : [size], 0.6 * Math.min(1, share * 3), 4);
  }

  static coilSecond(ctx, kiyo, share) {
    const [from, to] = KIYO.moves.coilSecond.ring;
    KiyoSigns.rings(ctx, kiyo.mark, [from + (to - from) * share, to + 8], 0.6, 5);
  }

  static dragUnder(ctx, { source, move }, share) {
    KiyoSigns.rings(ctx, source, [move.radius * (1.25 - 0.25 * share), move.radius * (1.6 - 0.45 * share)], 0.45 * Math.min(1, share * 3), 3);
  }

  static flick(ctx, { source }, share) {
    KiyoSigns.rings(ctx, source, [16 + 26 * share, 8 + 12 * share], 0.6, 2);
  }

  static snap(ctx, { skull }, share) {
    KiyoSigns.rings(ctx, skull, [54 + 10 * share], 0.5, 2);
  }

  static surge(ctx, kiyo, share) {
    const { lake } = kiyo.lair;
    ctx.save();
    ctx.fillStyle = POISON.color;
    ctx.globalAlpha = (kiyo.surgeKind === 'tighten' ? 0.26 : 0.12) * share;
    lake.trace(ctx, 0);
    ctx.fill();
    ctx.restore();
  }

  static mist(ctx, kiyo, share) {
    const { lake } = kiyo.lair;
    const random = new SeededRandom(37);
    const count = Math.round(22 * Math.max(0.35, Smoothness.look.sparks));
    ctx.save();
    ctx.fillStyle = POISON.color;
    for (let index = 0; index < count; index++) {
      const angle = random.next() * TAU;
      const far = Math.sqrt(random.next()) * (lake.minRadius + 130);
      const size = 60 + random.next() * 70;
      const reach = far * Math.min(1, share * 1.4);
      const x = lake.x + Math.cos(angle) * reach + Math.sin(kiyo.time + index) * 14;
      const y = lake.y + Math.sin(angle) * reach;
      for (const [part, opacity] of [[1, 0.035], [0.7, 0.045], [0.4, 0.05]]) {
        ctx.globalAlpha = opacity * share;
        ctx.beginPath();
        ctx.arc(x, y, size * part, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  static target(ctx, { mark, move }, share) {
    const { preview } = CONFIG.windupAnimation;
    ctx.save();
    ctx.strokeStyle = preview.color;
    ctx.globalAlpha = preview.slash.opacity;
    ctx.lineWidth = preview.slash.lineWidth;
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, move.radius * (1 - (1 - share) ** 3), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  static area(ctx, kiyo) {
    const { move, mark, attackType, lair } = kiyo;
    const { lineWidth, fillOpacity, lineOpacity } = CONFIG.enemyView.telegraphArea;
    ctx.save();
    ctx.fillStyle = CONFIG.theme.telegraph[attackType];
    ctx.strokeStyle = CONFIG.theme.telegraph[attackType];
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    if (move.cast === 'sweepTail') KiyoSigns.wedge(ctx, lair.lake, kiyo.sweepAngle, { degrees: move.degrees, beyond: kiyo.sweepReach });
    else ctx.arc(mark.x, mark.y, move.radius, 0, TAU);
    ctx.globalAlpha = fillOpacity;
    ctx.fill();
    ctx.globalAlpha = lineOpacity;
    kiyo.strokeDarkOutline(ctx, lineWidth);
    ctx.stroke();
    ctx.restore();
  }

  static wedge(ctx, lake, angle, { degrees, beyond }) {
    const half = (degrees * Math.PI) / 360;
    ctx.moveTo(lake.x, lake.y);
    for (let step = 0; step <= 40; step++) {
      const at = angle - half + (half * 2 * step) / 40;
      const reach = lake.radiusAt(at) + beyond;
      ctx.lineTo(lake.x + Math.cos(at) * reach, lake.y + Math.sin(at) * reach);
    }
    ctx.closePath();
  }
}
