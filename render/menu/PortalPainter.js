import { MENU_SCENE } from '../../data/menuScene.js';

const TAU = Math.PI * 2;

export class PortalPainter {
  render(ctx, time, shift, gaze) {
    const { x, y, radius, depth, core, glow } = MENU_SCENE.portal;
    ctx.save();
    ctx.translate(x + shift.x * depth, y + shift.y * depth);
    const halo = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius * 2.3);
    halo.addColorStop(0, glow);
    halo.addColorStop(1, `${glow}00`);
    ctx.save();
    ctx.globalAlpha = 0.42 + 0.06 * Math.sin(time * 1.7);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2.3, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    this.renderSwirl(ctx, time);
    this.renderEyes(ctx, time, gaze);
    this.renderRim(ctx, time);
    ctx.restore();
  }

  renderSwirl(ctx, time) {
    const { radius, arms, spin, swirl, edge } = MENU_SCENE.portal;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.clip();
    ctx.rotate(time * spin * 2);
    ctx.lineCap = 'round';
    for (let arm = 0; arm < arms; arm++) {
      ctx.rotate(TAU / arms);
      for (const [color, width, alpha, lag] of [[swirl, 20, 0.35, 0], [edge, 4, 0.5, 0.12]]) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let step = 0; step <= 48; step++) {
          const share = step / 48;
          const angle = share * 2.6 + lag;
          const distance = radius * (1.02 - share * 0.74);
          ctx.lineTo(Math.cos(angle) * distance, Math.sin(angle) * distance);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  renderRim(ctx, time) {
    const { radius, runes, spin, edge, rune } = MENU_SCENE.portal;
    ctx.save();
    ctx.strokeStyle = edge;
    for (const [size, width, alpha] of [[1, 5, 0.95], [1.13, 1.4, 0.7], [1.32, 1.4, 0.7]]) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, radius * size, 0, TAU);
      ctx.stroke();
    }
    ctx.rotate(-time * spin);
    ctx.strokeStyle = rune;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let index = 0; index < runes; index++) {
      ctx.save();
      ctx.rotate((index / runes) * TAU);
      ctx.translate(0, -radius * 1.225);
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 2 + index * 1.7) ** 2;
      this.traceRune(ctx, index);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  traceRune(ctx, index) {
    const shapes = [
      [[0, -7, 0, 7], [0, -4, 5, 0], [0, 2, -5, -2]],
      [[-4, -7, -4, 7], [-4, 0, 4, -7], [-4, 0, 4, 7]],
      [[0, -7, 5, 0], [5, 0, 0, 7], [0, 7, -5, 0], [-5, 0, 0, -7]],
      [[-5, 7, 0, -7], [0, -7, 5, 7], [-3, 2, 3, 2]],
    ];
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of shapes[index % shapes.length]) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
  }

  static openness(time) {
    const { every, open, fade, blink, blinkTime } = MENU_SCENE.eyes;
    const age = (time % every) - (every - open);
    if (age <= 0) return 0;
    const shown = Math.min(1, age / fade, (open - age) / fade);
    const sinceBlink = age % blink;
    return shown * (sinceBlink < blinkTime ? Math.abs(1 - (sinceBlink / blinkTime) * 2) : 1);
  }

  renderEyes(ctx, time, gaze) {
    const { gap, width, height, follow, color, pupil } = MENU_SCENE.eyes;
    const open = PortalPainter.openness(time);
    if (open <= 0) return;
    ctx.save();
    ctx.translate(gaze.x * follow, gaze.y * follow);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * gap, 0);
      ctx.rotate(side * 0.16);
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, width, height * open, 0, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = pupil;
      ctx.beginPath();
      ctx.ellipse(gaze.x * width * 0.4, gaze.y * height * 0.3, width * 0.2, height * 0.85 * open, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
