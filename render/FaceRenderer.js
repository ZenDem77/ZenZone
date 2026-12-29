import { CONFIG } from '../data/config.js';
import { EXPRESSIONS } from '../data/expressions.js';

const TAU = Math.PI * 2;

export class FaceRenderer {
  static get settings() {
    return CONFIG.enemyView.face;
  }

  static render(ctx, id, x, y, size, { time = 0, age = Infinity, gaze = {}, intensity = 1, speaking = false, look = {}, tint = null, flash = false } = {}) {
    const expression = EXPRESSIONS[id];
    const { ink, dark, pop, blink, scan } = FaceRenderer.settings;
    const color = flash ? dark : look.ink ?? ink;
    const face = { size, time, intensity, speaking, ink: color, tint: expression.tinted ? tint ?? color : color };
    const opening = Math.min(1, age / pop.duration);
    const stretch = opening < 1 ? pop.from + (1 - pop.from) * opening + Math.sin(opening * Math.PI) * pop.overshoot : 1;
    const wander = expression.scans ? Math.sin(time * scan.rate) * scan.reach * size : 0;
    ctx.save();
    ctx.translate(x + (gaze.x ?? 0) + wander, y + (gaze.y ?? 0));
    ctx.scale(1, stretch);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    const blinking = expression.blinks && time % blink.period < blink.duration;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * size * 0.55, 0);
      ctx.lineWidth = Math.max(2, size * 0.2);
      FaceRenderer[`${blinking ? 'closed' : expression.eyes}Eye`](ctx, side, face);
      ctx.restore();
      if (expression.brow) FaceRenderer.brow(ctx, side, expression.brow, face);
    }
    ctx.save();
    ctx.translate(0, size * 0.58);
    ctx.lineWidth = Math.max(1.8, size * 0.17);
    FaceRenderer[`${expression.mouth}Mouth`](ctx, face);
    ctx.restore();
    if (expression.sweat) FaceRenderer.sweat(ctx, face);
    ctx.restore();
  }

  static brow(ctx, side, { tilt, lift, uneven = 0 }, { size, intensity }) {
    const slope = tilt * size * 0.2 * (0.6 + 0.4 * intensity);
    const y = -size * (0.4 * lift + (side > 0 ? uneven * 0.4 : 0));
    ctx.lineWidth = Math.max(2, size * 0.19);
    ctx.beginPath();
    ctx.moveTo(side * size * 0.9, y - slope);
    ctx.lineTo(side * size * 0.24, y + slope);
    ctx.stroke();
  }

  static dotEye(ctx, side, { size }) {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.18, 0, TAU);
    ctx.fill();
  }

  static closedEye(ctx, side, { size }) {
    ctx.beginPath();
    ctx.arc(0, -size * 0.1, size * 0.28, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  static happyEye(ctx, side, { size }) {
    ctx.beginPath();
    ctx.arc(0, size * 0.1, size * 0.28, Math.PI + 0.2, -0.2);
    ctx.stroke();
  }

  static wideEye(ctx, side, { size, time }) {
    const { white, dark } = FaceRenderer.settings;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.36, 0, TAU);
    ctx.fillStyle = white;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, size * 0.12);
    ctx.strokeStyle = dark;
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(Math.sin(time * 40) * size * 0.02, 0, size * 0.13, 0, TAU);
    ctx.fill();
  }

  static halfEye(ctx, side, { size }) {
    ctx.beginPath();
    ctx.arc(0, -size * 0.04, size * 0.25, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, size * 0.12);
    ctx.stroke();
  }

  static glareEye(ctx, side, { size, tint, ink, intensity }) {
    const grow = 0.85 + 0.25 * intensity;
    ctx.scale(grow, grow);
    ctx.beginPath();
    ctx.moveTo(side * size * 0.38, -size * 0.26);
    ctx.lineTo(-side * size * 0.34, size * 0.08);
    ctx.quadraticCurveTo(side * size * 0.08, size * 0.32, side * size * 0.38, -size * 0.26);
    ctx.closePath();
    if (tint !== ink) {
      ctx.strokeStyle = FaceRenderer.settings.dark;
      ctx.lineWidth = Math.max(2.5, size * 0.24);
      ctx.stroke();
    }
    ctx.fillStyle = tint;
    ctx.fill();
  }

  static squeezeEye(ctx, side, { size }) {
    ctx.beginPath();
    ctx.moveTo(side * size * 0.26, -size * 0.24);
    ctx.lineTo(-side * size * 0.2, 0);
    ctx.lineTo(side * size * 0.26, size * 0.24);
    ctx.stroke();
  }

  static spiralEye(ctx, side, { size, time }) {
    const { turns, spin, steps } = FaceRenderer.settings.spiral;
    ctx.lineWidth = Math.max(1.6, size * 0.12);
    ctx.beginPath();
    for (let step = 0; step <= steps; step++) {
      const share = step / steps;
      const angle = side * (share * turns * TAU + time * spin);
      ctx.lineTo(Math.cos(angle) * share * size * 0.38, Math.sin(angle) * share * size * 0.38);
    }
    ctx.stroke();
  }

  static loweredEye(ctx, side, { size }) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.27, size * 0.04);
    ctx.quadraticCurveTo(0, size * 0.13, size * 0.27, size * 0.04);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, size * 0.1, size * 0.12, 0, Math.PI);
    ctx.fill();
  }

  static faintMouth(ctx, { size }) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.24, -size * 0.03);
    ctx.quadraticCurveTo(0, size * 0.13, size * 0.24, -size * 0.03);
    ctx.stroke();
  }

  static hiddenMouth() {}

  static flatMouth(ctx, { size }) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.2, 0);
    ctx.lineTo(size * 0.2, 0);
    ctx.stroke();
  }

  static sideMouth(ctx, { size }) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size * 0.34, -size * 0.08);
    ctx.stroke();
  }

  static frownMouth(ctx, { size }) {
    ctx.beginPath();
    ctx.arc(0, size * 0.3, size * 0.36, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
  }

  static smirkMouth(ctx, { size }) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.26, size * 0.04);
    ctx.quadraticCurveTo(size * 0.14, size * 0.24, size * 0.36, -size * 0.14);
    ctx.stroke();
  }

  static wavyMouth(ctx, { size, time }) {
    const shift = time * 9;
    ctx.beginPath();
    for (let step = 0; step <= 12; step++) {
      const share = step / 12;
      ctx.lineTo((share - 0.5) * size * 0.8, Math.sin(share * TAU * 1.5 + shift) * size * 0.09);
    }
    ctx.stroke();
  }

  static breatheMouth(ctx, { size, time }) {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.14, size * (0.13 + Math.sin(time * 2) * 0.05), 0, 0, TAU);
    ctx.fill();
  }

  static talkMouth(ctx, { size, time, speaking }) {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.24, size * (speaking ? 0.1 + Math.abs(Math.sin(time * 11)) * 0.16 : 0.08), 0, 0, TAU);
    ctx.fill();
  }

  static laughMouth(ctx, { size, time }) {
    const open = size * (0.2 + 0.16 * Math.abs(Math.sin(time * 17)));
    ctx.beginPath();
    ctx.moveTo(-size * 0.34, -size * 0.06);
    ctx.lineTo(size * 0.34, -size * 0.06);
    ctx.quadraticCurveTo(size * 0.26, open * 1.4, 0, open * 1.4);
    ctx.quadraticCurveTo(-size * 0.26, open * 1.4, -size * 0.34, -size * 0.06);
    ctx.closePath();
    ctx.fill();
  }

  static openMouth(ctx, { size }) {
    ctx.beginPath();
    ctx.ellipse(0, size * 0.1, size * 0.17, size * 0.24, 0, 0, TAU);
    ctx.fill();
  }

  static pantMouth(ctx, { size, time }) {
    ctx.beginPath();
    ctx.ellipse(0, size * 0.04, size * 0.25, size * (0.16 + Math.abs(Math.sin(time * 7)) * 0.12), 0, 0, TAU);
    ctx.fill();
  }

  static gritMouth(ctx, { size }) {
    const width = size * 0.72;
    const height = size * 0.3;
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height / 2, width, height, height * 0.35);
    ctx.fillStyle = FaceRenderer.settings.white;
    ctx.fill();
    ctx.strokeStyle = FaceRenderer.settings.dark;
    ctx.lineWidth = Math.max(1.4, size * 0.11);
    for (const share of [-0.17, 0.17]) {
      ctx.moveTo(width * share, -height / 2);
      ctx.lineTo(width * share, height / 2);
    }
    ctx.stroke();
  }

  static roarMouth(ctx, { size, intensity }) {
    const width = size * (0.3 + 0.12 * intensity);
    const height = size * (0.18 + 0.34 * intensity);
    ctx.beginPath();
    ctx.moveTo(-width, -size * 0.1);
    ctx.quadraticCurveTo(0, -size * 0.02, width, -size * 0.1);
    ctx.quadraticCurveTo(width * 0.9, height, 0, height);
    ctx.quadraticCurveTo(-width * 0.9, height, -width, -size * 0.1);
    ctx.fillStyle = FaceRenderer.settings.dark;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, size * 0.09);
    ctx.stroke();
    ctx.fillStyle = FaceRenderer.settings.white;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * width * 0.82, -size * 0.07);
      ctx.lineTo(side * width * 0.34, -size * 0.04);
      ctx.lineTo(side * width * 0.56, size * 0.17);
      ctx.fill();
    }
  }

  static grinMouth(ctx, { size, intensity }) {
    const width = size * (0.4 + 0.1 * intensity);
    ctx.beginPath();
    ctx.moveTo(-width, -size * 0.12);
    ctx.quadraticCurveTo(0, size * 0.06, width, -size * 0.12);
    ctx.quadraticCurveTo(0, size * (0.4 + 0.2 * intensity), -width, -size * 0.12);
    ctx.fillStyle = FaceRenderer.settings.white;
    ctx.fill();
    ctx.strokeStyle = FaceRenderer.settings.dark;
    ctx.lineWidth = Math.max(1.4, size * 0.1);
    for (const share of [-0.4, 0, 0.4]) {
      ctx.moveTo(width * share, -size * 0.03);
      ctx.lineTo(width * share, size * 0.15);
    }
    ctx.stroke();
  }

  static sweat(ctx, { size, time }) {
    const { color, period } = FaceRenderer.settings.sweat;
    const progress = (time / period) % 1;
    const width = size * 0.16;
    ctx.save();
    ctx.translate(size * 1.02, size * (-0.55 + progress * 0.5));
    ctx.globalAlpha *= Math.min(1, (1 - progress) * 3);
    ctx.beginPath();
    ctx.moveTo(0, -width * 1.9);
    ctx.quadraticCurveTo(width * 1.3, 0, 0, width);
    ctx.quadraticCurveTo(-width * 1.3, 0, 0, -width * 1.9);
    ctx.strokeStyle = FaceRenderer.settings.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }
}
