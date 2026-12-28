import { KIYO_BODY } from '../../data/kiyo/body.js';
import { GlowDisc } from '../../effects/GlowDisc.js';

const TAU = Math.PI * 2;
const { colors, skin } = KIYO_BODY;
const GLOW = { size: 0.5, opacity: 0.34, deep: 0.62, deepOpacity: 0.26 };
const EYE = { front: [0.86, 0.3], back: [0.12, 0.66], brow: [0.42, 0.4], out: [0.52, 0.72], glow: [0.5, 0.52] };

export class KiyoHeadArt {
  static draw(ctx, { x, y, angle, radius, rise = 0 }, { gape = 0, squint = 0.4, stretch = 0, swell = 0, tongue = 0, eyes = 1, flash = false } = {}) {
    ctx.save();
    ctx.translate(x, y);
    KiyoHeadArt.shade(ctx, angle, radius, rise);
    ctx.rotate(angle);
    const size = radius * (1 + Math.max(0, rise) * 0.05);
    ctx.scale(size * (1 + 0.16 * stretch), size * (1 - 0.1 * stretch));
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (swell > 0.01) KiyoHeadArt.throat(ctx, swell);
    if (tongue > 0) KiyoHeadArt.tongue(ctx, tongue);
    if (gape > 0.03) KiyoHeadArt.mouth(ctx, gape);
    ctx.save();
    ctx.translate(-0.34 * gape, 0);
    ctx.scale(1 - 0.16 * gape, 1 + 0.05 * gape);
    KiyoHeadArt.skull(ctx, flash);
    if (!flash) KiyoHeadArt.plates(ctx);
    KiyoHeadArt.eyes(ctx, squint, eyes);
    if (!flash) KiyoHeadArt.brows(ctx);
    ctx.restore();
    ctx.restore();
  }

  static top(ctx) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    KiyoHeadArt.skull(ctx, false);
    KiyoHeadArt.plates(ctx);
  }

  static shade(ctx, angle, radius, rise) {
    const high = Math.max(0, rise + 0.3) * radius * 0.6;
    ctx.save();
    ctx.translate(skin.shade.x * high, skin.shade.y * high);
    ctx.rotate(angle);
    ctx.scale(radius, radius);
    ctx.globalAlpha *= skin.shade.opacity;
    ctx.fillStyle = colors.shadow;
    KiyoHeadArt.outline(ctx);
    ctx.fill();
    ctx.restore();
  }

  static under(ctx, { x, y, angle, radius }, strength) {
    if (strength <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = colors.shadow;
    for (const size of [1.3, 1.18, 1.06]) {
      ctx.save();
      ctx.scale(radius * size, radius * size);
      ctx.globalAlpha *= 0.34 * strength;
      KiyoHeadArt.outline(ctx);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  static outline(ctx) {
    ctx.beginPath();
    ctx.moveTo(-1.35, -0.56);
    ctx.bezierCurveTo(-1.12, -0.72, -1, -1.06, -0.62, -1.06);
    ctx.bezierCurveTo(-0.2, -1.04, 0.1, -0.86, 0.44, -0.74);
    ctx.bezierCurveTo(0.9, -0.6, 1.3, -0.52, 1.56, -0.3);
    ctx.quadraticCurveTo(1.72, -0.14, 1.72, 0);
    ctx.quadraticCurveTo(1.72, 0.14, 1.56, 0.3);
    ctx.bezierCurveTo(1.3, 0.52, 0.9, 0.6, 0.44, 0.74);
    ctx.bezierCurveTo(0.1, 0.86, -0.2, 1.04, -0.62, 1.06);
    ctx.bezierCurveTo(-1, 1.06, -1.12, 0.72, -1.35, 0.56);
    ctx.quadraticCurveTo(-1.46, 0, -1.35, -0.56);
    ctx.closePath();
  }

  static skull(ctx, flash) {
    KiyoHeadArt.outline(ctx);
    ctx.fillStyle = flash ? colors.hit : colors.base;
    ctx.fill();
    if (!flash) {
      ctx.save();
      ctx.clip();
      [[colors.low, 0.94, -0.03], [colors.middle, 0.66, -0.06], [colors.high, 0.36, -0.1]].forEach(([color, size, lean]) => {
        ctx.save();
        ctx.translate(0.05, lean);
        ctx.scale(size + 0.04, size);
        ctx.fillStyle = color;
        KiyoHeadArt.outline(ctx);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    }
    KiyoHeadArt.outline(ctx);
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 0.07;
    ctx.stroke();
  }

  static line(ctx, points) {
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  }

  static plates(ctx) {
    ctx.fillStyle = colors.blotch;
    ctx.globalAlpha *= 0.7;
    ctx.beginPath();
    KiyoHeadArt.line(ctx, [[1.1, 0], [0.34, -0.2], [-0.4, -0.5], [-1.25, -0.42], [-0.9, 0], [-1.25, 0.42], [-0.4, 0.5], [0.34, 0.2]]);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha /= 0.7;
    ctx.strokeStyle = colors.scale;
    ctx.lineWidth = 0.028;
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * 0.8;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      KiyoHeadArt.line(ctx, [[1.62, side * 0.02], [1.3, side * 0.16], [0.9, side * 0.14], [0.34, side * 0.2], [-0.06, side * 0.3], [-0.52, side * 0.24], [-0.9, side * 0.02]]);
      KiyoHeadArt.line(ctx, [[-0.06, side * 0.3], [-0.2, side * 0.62], [-0.56, side * 0.78], [-0.94, side * 0.7]]);
      KiyoHeadArt.line(ctx, [[-0.52, side * 0.24], [-0.56, side * 0.78]]);
      KiyoHeadArt.line(ctx, [[0.34, side * 0.2], [0.34, 0]]);
      KiyoHeadArt.line(ctx, [[-0.06, side * 0.3], [-0.06, 0]]);
      KiyoHeadArt.line(ctx, [[0.9, side * 0.14], [0.98, side * 0.42]]);
      KiyoHeadArt.line(ctx, [[1.3, side * 0.16], [1.34, side * 0.4]]);
    }
    ctx.stroke();
    ctx.globalAlpha = before;
    ctx.fillStyle = colors.edge;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(1.42, side * 0.2, 0.085, 0.04, side * 0.7, 0, TAU);
      ctx.fill();
      for (const [pitX, pitY] of [[1.1, 0.5], [0.94, 0.56], [0.78, 0.61]]) {
        ctx.beginPath();
        ctx.ellipse(pitX, side * pitY, 0.045, 0.028, side * -0.3, 0, TAU);
        ctx.fill();
      }
    }
    ctx.strokeStyle = colors.gleam;
    ctx.globalAlpha = before * 0.5;
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(-0.72, -0.9);
    ctx.quadraticCurveTo(-0.3, -0.9, -0.02, -0.76);
    ctx.moveTo(1.24, -0.3);
    ctx.quadraticCurveTo(1.44, -0.26, 1.58, -0.1);
    ctx.stroke();
    ctx.globalAlpha = before;
  }

  static eyeShape(ctx, side, squint, grow = 0) {
    const { front, back, brow, out } = EYE;
    const lid = 1 - 0.55 * squint;
    const wide = brow[1] + (out[1] - brow[1]) * lid + grow;
    ctx.beginPath();
    ctx.moveTo(front[0] + grow, side * (front[1] - grow * 0.3));
    ctx.quadraticCurveTo(out[0] + 0.14, side * wide, back[0] - grow, side * (back[1] + grow * 0.4));
    ctx.quadraticCurveTo(brow[0], side * (brow[1] + 0.07 - grow), front[0] + grow, side * (front[1] - grow * 0.3));
    ctx.closePath();
  }

  static eyes(ctx, squint, strength) {
    const before = ctx.globalAlpha;
    for (const side of [-1, 1]) {
      GlowDisc.render(ctx, EYE.glow[0], side * EYE.glow[1], GLOW.size, colors.ember, GLOW.opacity * strength);
      ctx.fillStyle = colors.socket;
      KiyoHeadArt.eyeShape(ctx, side, squint * 0.5, 0.085);
      ctx.fill();
      ctx.save();
      KiyoHeadArt.eyeShape(ctx, side, squint);
      ctx.clip();
      const iris = ctx.createRadialGradient(0.5, side * 0.52, 0.02, 0.5, side * 0.52, 0.42);
      iris.addColorStop(0, colors.core);
      iris.addColorStop(0.3, colors.ember);
      iris.addColorStop(1, colors.iris);
      ctx.globalAlpha = before * strength;
      ctx.fillStyle = iris;
      ctx.fillRect(-0.1, side > 0 ? 0 : -1, 1.2, 1);
      ctx.fillStyle = colors.slit;
      ctx.translate(0.5, side * 0.52);
      ctx.rotate(side * -0.46 + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.26, 0.036, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = before;
    }
  }

  static brows(ctx) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = colors.base;
      ctx.beginPath();
      ctx.moveTo(1.08, side * 0.2);
      ctx.quadraticCurveTo(0.56, side * 0.36, 0.02, side * 0.74);
      ctx.quadraticCurveTo(-0.16, side * 0.7, -0.14, side * 0.56);
      ctx.quadraticCurveTo(0.3, side * 0.24, 1.08, side * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = side < 0 ? colors.gleam : colors.rim;
      ctx.lineWidth = 0.032;
      const before = ctx.globalAlpha;
      ctx.globalAlpha = before * 0.65;
      ctx.beginPath();
      ctx.moveTo(1, side * 0.21);
      ctx.quadraticCurveTo(0.34, side * 0.25, -0.12, side * 0.57);
      ctx.stroke();
      ctx.globalAlpha = before;
    }
  }

  static mouth(ctx, gape) {
    const front = 1.5 + 0.42 * gape;
    const wide = 0.62 + 0.3 * gape;
    ctx.fillStyle = colors.lip;
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(-0.7, -0.98);
    ctx.bezierCurveTo(0.2, -1.1 - 0.1 * gape, front - 0.3, -wide, front, 0);
    ctx.bezierCurveTo(front - 0.3, wide, 0.2, 1.1 + 0.1 * gape, -0.7, 0.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colors.gum;
    ctx.beginPath();
    ctx.moveTo(-0.6, -0.84);
    ctx.bezierCurveTo(0.2, -0.94, front - 0.4, -wide * 0.82, front - 0.13, 0);
    ctx.bezierCurveTo(front - 0.4, wide * 0.82, 0.2, 0.94, -0.6, 0.84);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors.throat;
    ctx.beginPath();
    ctx.ellipse(0.55, 0, 0.78, 0.5 * (0.5 + 0.5 * gape), 0, 0, TAU);
    ctx.fill();
    for (const side of [-1, 1]) {
      KiyoHeadArt.fang(ctx, front - 0.16, side * 0.2, -0.3 * gape, side * -0.05, 0.075);
      KiyoHeadArt.fang(ctx, front - 0.36, side * (wide * 0.58), -0.24 * gape, side * -0.1, 0.06);
      KiyoHeadArt.fang(ctx, front - 0.66, side * (wide * 0.8), -0.18 * gape, side * -0.14, 0.05);
      KiyoHeadArt.fang(ctx, 1.02, side * 0.36, 0.58 * gape, side * -0.12, 0.1);
      KiyoHeadArt.fang(ctx, 0.82, side * 0.52, 0.34 * gape, side * -0.1, 0.07);
    }
  }

  static fang(ctx, x, y, dx, dy, width) {
    const length = Math.hypot(dx, dy) || 1;
    const [ax, ay] = [(-dy / length) * width, (dx / length) * width];
    ctx.beginPath();
    ctx.moveTo(x + ax, y + ay);
    ctx.quadraticCurveTo(x + ax * 0.8 + dx * 0.6, y + ay * 0.8 + dy * 0.3, x + dx, y + dy);
    ctx.quadraticCurveTo(x - ax * 0.8 + dx * 0.5, y - ay * 0.8 + dy * 0.3, x - ax, y - ay);
    ctx.closePath();
    ctx.fillStyle = colors.fang;
    ctx.fill();
    ctx.strokeStyle = colors.fangShade;
    ctx.lineWidth = 0.02;
    ctx.stroke();
  }

  static tongue(ctx, reach) {
    ctx.strokeStyle = colors.tongue;
    ctx.lineWidth = 0.075;
    ctx.beginPath();
    ctx.moveTo(1.5, 0);
    ctx.lineTo(1.72 + 0.5 * reach, 0);
    ctx.quadraticCurveTo(1.9 + 0.5 * reach, -0.04, 2.02 + 0.6 * reach, -0.2);
    ctx.moveTo(1.72 + 0.5 * reach, 0);
    ctx.quadraticCurveTo(1.9 + 0.5 * reach, 0.04, 2.02 + 0.6 * reach, 0.2);
    ctx.stroke();
  }

  static throat(ctx, swell) {
    ctx.fillStyle = colors.low;
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    ctx.ellipse(-1.15, 0, 0.85 + 0.25 * swell, 0.62 + 0.7 * swell, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = colors.scale;
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    for (const at of [-1.6, -1.3, -1, -0.7]) {
      ctx.moveTo(at, -(0.5 + 0.5 * swell));
      ctx.quadraticCurveTo(at + 0.14, 0, at, 0.5 + 0.5 * swell);
    }
    ctx.stroke();
  }

  static streaks(ctx, trail) {
    if (trail.length < 2) return;
    const { life, width } = KIYO_BODY.motion.trail;
    ctx.save();
    ctx.strokeStyle = colors.ember;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const spots = trail.map(({ x, y, angle, radius, age }) => ({ x: x + (Math.cos(angle) * EYE.glow[0] - Math.sin(angle) * EYE.glow[1] * side) * radius, y: y + (Math.sin(angle) * EYE.glow[0] + Math.cos(angle) * EYE.glow[1] * side) * radius, radius, left: 1 - age / life }));
      for (let index = 1; index < spots.length; index++) {
        const { x, y, radius, left } = spots[index];
        ctx.globalAlpha = 0.6 * left;
        ctx.lineWidth = Math.max(0.5, radius * width * left);
        ctx.beginPath();
        ctx.moveTo(spots[index - 1].x, spots[index - 1].y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  static sunkEyes(ctx, { x, y, angle, radius }, open) {
    if (open <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(radius, radius);
    for (const side of [-1, 1]) {
      GlowDisc.render(ctx, EYE.glow[0], side * EYE.glow[1], GLOW.deep, colors.ember, GLOW.deepOpacity * open);
      ctx.save();
      ctx.globalAlpha *= Math.min(1, open * 1.4);
      KiyoHeadArt.eyeShape(ctx, side, 1.75 - 1.4 * open);
      ctx.fillStyle = colors.ember;
      ctx.fill();
      ctx.clip();
      GlowDisc.render(ctx, 0.52, side * 0.5, 0.26, colors.core, 0.9);
      ctx.fillStyle = colors.slit;
      ctx.translate(0.5, side * 0.52);
      ctx.rotate(side * -0.46 + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.26, 0.03, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
