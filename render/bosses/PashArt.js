import { PASH_LOOK } from '../../data/pash/look.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { FistArt } from './FistArt.js';

const TAU = Math.PI * 2;
const BEHIND = -0.5;

export class PashArt {
  static under(ctx, boss, { x, y }) {
    const { radius, kit, robed } = boss;
    const { figure } = boss.painted;
    GlowDisc.render(ctx, x, y, radius * 2, kit.colors.glow, 0.34);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    PashArt.sashTails(ctx, figure.cloth.hem);
    if (robed) PashArt.robe(ctx, figure.cloth.hem);
    else PashArt.torso(ctx, figure.cloth.hem);
    PashArt.topknot(ctx, figure.cloth.knot);
    PashArt.hands(ctx, boss, figure, (hand) => hand.y < BEHIND);
    ctx.restore();
  }

  static over(ctx, boss, { x, y }) {
    const { figure } = boss.painted;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(boss.radius, boss.radius);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    PashArt.wrinkles(ctx);
    if (boss.robed) PashArt.collar(ctx);
    PashArt.beard(ctx, figure.cloth.beard);
    PashArt.hands(ctx, boss, figure, (hand) => hand.y >= BEHIND);
    ctx.restore();
  }

  static ink(ctx, fill, width = 0.075) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = PASH_LOOK.ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  static robe(ctx, { x, y }) {
    const { robe, robeDark, lining, sash } = PASH_LOOK;
    const low = 1.42 + y * 0.35;
    ctx.beginPath();
    ctx.moveTo(-0.92, 0.1);
    ctx.quadraticCurveTo(-1.12, 0.62, -0.98 + x, low - 0.06);
    ctx.quadraticCurveTo(-0.7 + x, low + 0.1, -0.42 + x, low);
    ctx.quadraticCurveTo(0 + x, low + 0.14, 0.42 + x, low);
    ctx.quadraticCurveTo(0.7 + x, low + 0.1, 0.98 + x, low - 0.06);
    ctx.quadraticCurveTo(1.12, 0.62, 0.92, 0.1);
    ctx.closePath();
    PashArt.ink(ctx, robe);
    ctx.beginPath();
    ctx.moveTo(-0.16, 0.8);
    ctx.quadraticCurveTo(-0.24 + x * 0.6, 1.15, -0.28 + x, low + 0.03);
    ctx.quadraticCurveTo(x, low + 0.12, 0.28 + x, low + 0.03);
    ctx.quadraticCurveTo(0.24 + x * 0.6, 1.15, 0.16, 0.8);
    ctx.closePath();
    ctx.fillStyle = robeDark;
    ctx.fill();
    ctx.strokeStyle = lining;
    ctx.lineWidth = 0.07;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 0.16, 0.8);
      ctx.quadraticCurveTo(side * 0.24 + x * 0.6, 1.15, side * 0.28 + x, low + 0.03);
      ctx.stroke();
    });
    ctx.strokeStyle = robeDark;
    ctx.lineWidth = 0.05;
    [-0.66, 0.66].forEach((fold) => {
      ctx.beginPath();
      ctx.moveTo(fold, 1.08);
      ctx.quadraticCurveTo(fold * 1.06 + x * 0.5, 1.24, fold * 1.04 + x, low - 0.02);
      ctx.stroke();
    });
    PashArt.belt(ctx, 0.99, sash);
  }

  static torso(ctx, { x, y }) {
    const { skin, shade, trousers, sash, wrap, ink } = PASH_LOOK;
    const low = 1.46 + y * 0.12;
    ctx.beginPath();
    ctx.moveTo(-0.6, 1.02);
    ctx.quadraticCurveTo(-0.86 + x * 0.3, 1.26, -0.6 + x * 0.35, low);
    ctx.lineTo(-0.12 + x * 0.35, low);
    ctx.lineTo(0, 1.24);
    ctx.lineTo(0.12 + x * 0.35, low);
    ctx.lineTo(0.6 + x * 0.35, low);
    ctx.quadraticCurveTo(0.86 + x * 0.3, 1.26, 0.6, 1.02);
    ctx.closePath();
    PashArt.ink(ctx, trousers);
    ctx.beginPath();
    ctx.moveTo(-0.84, 0.3);
    ctx.quadraticCurveTo(-0.8, 0.8, -0.58, 1.08);
    ctx.lineTo(0.58, 1.08);
    ctx.quadraticCurveTo(0.8, 0.8, 0.84, 0.3);
    ctx.closePath();
    PashArt.ink(ctx, skin);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = shade;
    ctx.lineWidth = 0.045;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 0.7, 0.9);
      ctx.quadraticCurveTo(side * 0.5, 0.98, side * 0.36, 0.92);
      ctx.stroke();
    });
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.28;
    ctx.beginPath();
    ctx.moveTo(-0.95, 0.5);
    ctx.lineTo(0.6, 1.2);
    ctx.stroke();
    ctx.strokeStyle = wrap;
    ctx.lineWidth = 0.18;
    ctx.stroke();
    ctx.restore();
    PashArt.belt(ctx, 1.1, sash);
  }

  static belt(ctx, y, color) {
    ctx.beginPath();
    ctx.moveTo(-0.74, y - 0.05);
    ctx.quadraticCurveTo(0, y + 0.12, 0.74, y - 0.05);
    ctx.strokeStyle = PASH_LOOK.ink;
    ctx.lineWidth = 0.23;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.13;
    ctx.stroke();
  }

  static sashTails(ctx, { x, y }) {
    [0.62, 0.86].forEach((reach, index) => {
      ctx.beginPath();
      ctx.moveTo(0.66, 1);
      ctx.quadraticCurveTo(1 + x * 0.5, 1.08 + y * 0.4, 0.72 + reach * 0.62 + x * 1.2, 1.12 + reach * 0.36 + y);
      ctx.strokeStyle = PASH_LOOK.ink;
      ctx.lineWidth = 0.2;
      ctx.stroke();
      ctx.strokeStyle = index ? PASH_LOOK.sash : PASH_LOOK.lining;
      ctx.lineWidth = 0.11;
      ctx.stroke();
    });
  }

  static collar(ctx) {
    const { robe, lining, ink } = PASH_LOOK;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 1.02, 0.02);
      ctx.quadraticCurveTo(side * 1, 0.72, side * 0.1, 1.02);
      ctx.quadraticCurveTo(side * 0.72, 0.72, side * 0.84, 0.16);
      ctx.closePath();
      PashArt.ink(ctx, robe, 0.06);
      ctx.beginPath();
      ctx.moveTo(side * 0.86, 0.2);
      ctx.quadraticCurveTo(side * 0.72, 0.74, side * 0.14, 0.99);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.12;
      ctx.stroke();
      ctx.strokeStyle = lining;
      ctx.lineWidth = 0.065;
      ctx.stroke();
    });
  }

  static wrinkles(ctx) {
    ctx.strokeStyle = PASH_LOOK.shade;
    ctx.lineWidth = 0.045;
    [[-0.66, 0.22], [-0.54, 0.3]].forEach(([y, half]) => {
      ctx.beginPath();
      ctx.moveTo(-half, y + 0.03);
      ctx.quadraticCurveTo(0, y - 0.05, half, y + 0.03);
      ctx.stroke();
    });
  }

  static beard(ctx, { x, y }) {
    const { hair, hairShade } = PASH_LOOK;
    const tip = { x: x * 1.1, y: 1.52 + y * 0.8 };
    ctx.beginPath();
    ctx.moveTo(-0.62, 0.44);
    ctx.quadraticCurveTo(-0.62 + x * 0.2, 0.92, -0.3 + x * 0.6, 1.14 + y * 0.4);
    ctx.quadraticCurveTo(-0.14 + x * 0.9, 1.26 + y * 0.6, tip.x, tip.y);
    ctx.quadraticCurveTo(0.14 + x * 0.9, 1.26 + y * 0.6, 0.3 + x * 0.6, 1.14 + y * 0.4);
    ctx.quadraticCurveTo(0.62 + x * 0.2, 0.92, 0.62, 0.44);
    ctx.quadraticCurveTo(0.38, 0.72, 0, 0.66);
    ctx.quadraticCurveTo(-0.38, 0.72, -0.62, 0.44);
    ctx.closePath();
    PashArt.ink(ctx, hair, 0.065);
    ctx.strokeStyle = hairShade;
    ctx.lineWidth = 0.045;
    [-0.24, 0, 0.24].forEach((from) => {
      ctx.beginPath();
      ctx.moveTo(from, 0.8);
      ctx.quadraticCurveTo(from * 0.9 + x * 0.5, 1.02 + y * 0.3, from * 0.35 + x * 0.95, 1.26 + y * 0.6);
      ctx.stroke();
    });
  }

  static topknot(ctx, { x, y }) {
    const { hair, sash } = PASH_LOOK;
    ctx.beginPath();
    ctx.moveTo(-0.12, -0.92);
    ctx.quadraticCurveTo(-0.34 + x * 0.5, -1.18, x * 0.9, -1.42 + y * 0.6);
    ctx.quadraticCurveTo(0.34 + x * 0.5, -1.18, 0.12, -0.92);
    ctx.closePath();
    PashArt.ink(ctx, hair, 0.065);
    ctx.beginPath();
    ctx.moveTo(-0.15, -1.01);
    ctx.lineTo(0.15, -1.01);
    ctx.strokeStyle = PASH_LOOK.ink;
    ctx.lineWidth = 0.17;
    ctx.stroke();
    ctx.strokeStyle = sash;
    ctx.lineWidth = 0.09;
    ctx.stroke();
  }

  static hands(ctx, boss, { hands }, wanted) {
    hands.forEach((hand, index) => {
      if (wanted(hand)) PashArt.hand(ctx, hand, index ? 1 : -1, boss.angle);
    });
  }

  static hand(ctx, { x, y, open, tail }, side, angle) {
    const { skin, wrap, wrapShade, ink, hand } = PASH_LOOK;
    const size = hand / 40;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + tail.x) / 2, (y + tail.y) / 2 + 0.22, tail.x - (x - tail.x) * 0.3 + side * 0.1, tail.y + 0.42);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.13;
    ctx.stroke();
    ctx.strokeStyle = wrap;
    ctx.lineWidth = 0.065;
    ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (Math.cos(angle) < 0) ctx.scale(1, -1);
    if (open > 0.5) FistArt.open(ctx, size * 1.15);
    else FistArt.closed(ctx, size);
    PashArt.ink(ctx, skin, 0.07);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = wrap;
    ctx.fillRect(-size * 1.1, -size, size * 1.1, size * 2);
    ctx.strokeStyle = wrapShade;
    ctx.lineWidth = 0.035;
    [-0.62, -0.34, -0.06].forEach((at) => {
      ctx.beginPath();
      ctx.moveTo(size * at, -size);
      ctx.lineTo(size * (at + 0.22), size);
      ctx.stroke();
    });
    ctx.restore();
    if (open <= 0.5) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.04;
      [-0.31, 0, 0.31].forEach((at) => {
        ctx.beginPath();
        ctx.moveTo(size * 0.4, at * size);
        ctx.lineTo(size * 0.78, at * size);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  static brows(ctx, { x, y }, radius, tilt = -0.15) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.lineJoin = 'round';
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 0.3, -0.3);
      ctx.scale(side, 1);
      ctx.rotate(-tilt * 0.4);
      ctx.beginPath();
      ctx.moveTo(-0.16, 0.05);
      ctx.quadraticCurveTo(0.02, -0.13, 0.3, -0.04);
      ctx.quadraticCurveTo(0.4, 0.04, 0.42, 0.16);
      ctx.quadraticCurveTo(0.2, 0.03, -0.16, 0.05);
      ctx.closePath();
      PashArt.ink(ctx, PASH_LOOK.hair, 0.045);
      ctx.restore();
    });
    ctx.restore();
  }

  static shade(ctx, boss, { x, y }, clock) {
    const { dark, eye, opacity } = PASH_LOOK.echo;
    const { radius } = boss;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.beginPath();
    ctx.arc(0, 0, 0.97, 0, TAU);
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.restore();
    [-1, 1].forEach((side) => {
      GlowDisc.render(ctx, x + side * radius * 0.3, y, radius * (0.24 + 0.03 * Math.sin(clock * 3)), eye, 1);
      ctx.beginPath();
      ctx.ellipse(x + side * radius * 0.3, y, radius * 0.11, radius * 0.06, side * -0.25, 0, TAU);
      ctx.fillStyle = '#fff6dc';
      ctx.fill();
    });
  }
}
