import { COMPANION } from '../data/companion.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { KeepsakeRenderer } from './KeepsakeRenderer.js';

const TAU = Math.PI * 2;
const NO_LOOK = { x: 0, y: 0 };

export class CompanionRenderer {
  static form({ companion }) {
    return { worn: companion.worn, mended: companion.mended, soulbound: companion.soulbound };
  }

  static render(ctx, { x, y, time = 0, scale = 1, opacity = 1, face = 'open', look = NO_LOOK, shake = 0, tilt = 0, squash = 0, violet = 0, glow = 1, form = {} }) {
    const { colors, light, final, blink } = COMPANION;
    const radius = COMPANION.radius * (form.soulbound ? final.scale : 1);
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x + Math.sin(time * 47) * shake, y);
    ctx.scale(scale, scale);
    GlowDisc.render(ctx, 0, 0, light.radius * (1 + Math.sin(time * 2.4) * 0.06) * (form.soulbound ? 1.3 : 1), colors.glow, light.opacity * glow);
    ctx.rotate(tilt);
    ctx.scale(1 + squash, 1 - squash);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (form.soulbound) CompanionRenderer.wings(ctx, radius, time);
    CompanionRenderer.body(ctx, radius, time);
    const blinking = face === 'open' && time % blink.period < blink.duration;
    ctx.save();
    ctx.translate(look.x * radius * 0.2, look.y * radius * 0.16);
    CompanionRenderer.face(ctx, blinking ? 'closed' : face, radius);
    ctx.restore();
    if (form.worn) KeepsakeRenderer.wear(ctx, form.worn, radius);
    if (form.mended || violet > 0) CompanionRenderer.pendant(ctx, radius, violet, form.mended);
    ctx.restore();
  }

  static body(ctx, radius, time) {
    const { colors } = COMPANION;
    const sway = Math.sin(time * 2.1) * 0.05;
    ctx.fillStyle = colors.body;
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = Math.max(1, radius * 0.13);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.86, radius * 0.1);
    ctx.quadraticCurveTo(-radius * 0.96, -radius * 0.55, -radius * (0.74 + sway), -radius * 1.3);
    ctx.quadraticCurveTo(-radius * 0.36, -radius * 1.12, -radius * 0.24, -radius * 0.9);
    ctx.quadraticCurveTo(0, -radius * 0.98, radius * 0.24, -radius * 0.9);
    ctx.quadraticCurveTo(radius * 0.36, -radius * 1.12, radius * (0.74 - sway), -radius * 1.3);
    ctx.quadraticCurveTo(radius * 0.96, -radius * 0.55, radius * 0.86, radius * 0.1);
    ctx.bezierCurveTo(radius * 0.86, radius * 0.75, radius * 0.4, radius * 0.94, radius * sway * 3, radius * 1.22);
    ctx.bezierCurveTo(-radius * 0.4, radius * 0.94, -radius * 0.86, radius * 0.75, -radius * 0.86, radius * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = colors.shade;
    ctx.beginPath();
    ctx.ellipse(0, radius * 1.08, radius * 1.1, radius * 0.56, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  }

  static face(ctx, face, radius) {
    const { eye, cheek } = COMPANION.colors;
    ctx.fillStyle = cheek;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * radius * 0.56, radius * 0.34, radius * 0.17, radius * 0.1, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = eye;
    ctx.strokeStyle = eye;
    ctx.lineWidth = Math.max(1, radius * 0.13);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * radius * 0.34, 0);
      CompanionRenderer.eyes[face](ctx, radius, side);
      ctx.restore();
    }
    CompanionRenderer.mouths[face]?.(ctx, radius);
  }

  static eyes = {
    open: (ctx, r) => { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.12, r * 0.17, 0, 0, TAU); ctx.fill(); },
    wide: (ctx, r) => { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.17, r * 0.22, 0, 0, TAU); ctx.fill(); ctx.fillStyle = COMPANION.colors.body; ctx.beginPath(); ctx.arc(-r * 0.04, -r * 0.08, r * 0.06, 0, TAU); ctx.fill(); },
    closed: (ctx, r) => { ctx.beginPath(); ctx.arc(0, -r * 0.04, r * 0.16, 0.25, Math.PI - 0.25); ctx.stroke(); },
    happy: (ctx, r) => { ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.17, Math.PI + 0.2, -0.2); ctx.stroke(); },
    sad: (ctx, r, side) => { ctx.beginPath(); ctx.ellipse(0, r * 0.08, r * 0.11, r * 0.13, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-side * r * 0.14, -r * 0.24); ctx.lineTo(side * r * 0.14, -r * 0.14); ctx.stroke(); },
  };

  static mouths = {
    happy: (ctx, r) => { ctx.beginPath(); ctx.arc(0, r * 0.24, r * 0.14, 0, Math.PI); ctx.fill(); },
    wide: (ctx, r) => { ctx.beginPath(); ctx.ellipse(0, r * 0.4, r * 0.07, r * 0.09, 0, 0, TAU); ctx.fill(); },
    sad: (ctx, r) => { ctx.beginPath(); ctx.arc(0, r * 0.52, r * 0.1, Math.PI + 0.4, -0.4); ctx.stroke(); },
  };

  static wings(ctx, radius, time) {
    const { wing } = COMPANION.final;
    const { body, edge } = COMPANION.colors;
    ctx.save();
    ctx.fillStyle = body;
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(0.8, radius * 0.08);
    ctx.globalAlpha *= 0.82;
    for (const side of [-1, 1]) {
      for (const [turn, size] of [[-0.45, 1], [0.3, 0.7]]) {
        ctx.save();
        ctx.translate(side * radius * 0.6, radius * 0.1);
        ctx.scale(side, 1);
        ctx.rotate(turn + Math.sin(time * wing.rate) * wing.swing * size);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(radius * wing.length * 0.5 * size, -radius * wing.width * size, radius * wing.length * size, 0);
        ctx.quadraticCurveTo(radius * wing.length * 0.5 * size, radius * wing.width * 0.5 * size, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  static pendant(ctx, radius, violet, whole) {
    const { cord } = COMPANION.charm;
    ctx.save();
    ctx.strokeStyle = cord;
    ctx.lineWidth = Math.max(0.8, radius * 0.08);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.62, radius * 0.56);
    ctx.quadraticCurveTo(0, radius * 1.05, radius * 0.62, radius * 0.56);
    ctx.stroke();
    ctx.restore();
    CompanionRenderer.charm(ctx, 0, radius * 0.98, radius * 0.34, { whole, violet });
  }

  static charm(ctx, x, y, size, { whole = false, violet = 0, open = 0, time = 0 } = {}) {
    const { shell, shellEdge, crack } = COMPANION.charm;
    ctx.save();
    ctx.translate(x, y);
    if (violet > 0) GlowDisc.render(ctx, 0, 0, size * (5 + Math.sin(time * 5) * 0.4), COMPANION.charm.violet, violet * 0.85);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(0.8, size * 0.14);
    ctx.strokeStyle = shellEdge;
    ctx.fillStyle = shell;
    ctx.beginPath();
    for (let index = 0; index < 8; index++) {
      const angle = ((index + 0.5) / 8) * TAU;
      ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -size * 1.18, size * 0.24, 0, TAU);
    ctx.stroke();
    if (violet > 0) {
      ctx.save();
      ctx.globalAlpha *= violet;
      ctx.fillStyle = COMPANION.charm.violet;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.62, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = whole ? crack : shellEdge;
    ctx.lineWidth = Math.max(0.8, size * (whole ? 0.1 : 0.12 + open * 0.24));
    if (open > 0) ctx.strokeStyle = crack;
    ctx.beginPath();
    if (whole) CompanionRenderer.flake(ctx, size * 0.56);
    else [[-0.3, -0.86], [0.08, -0.4], [-0.18, 0], [0.22, 0.34], [-0.02, 0.88]].forEach(([px, py]) => ctx.lineTo(px * size, py * size));
    ctx.stroke();
    ctx.restore();
  }

  static flake(ctx, size) {
    for (let arm = 0; arm < 6; arm++) {
      const angle = (arm / 6) * TAU - Math.PI / 2;
      const at = (reach, turn = 0) => [Math.cos(angle + turn) * size * reach, Math.sin(angle + turn) * size * reach];
      ctx.moveTo(0, 0);
      ctx.lineTo(...at(1));
      ctx.moveTo(...at(0.86, 0.32));
      ctx.lineTo(...at(0.58));
      ctx.lineTo(...at(0.86, -0.32));
    }
  }
}
