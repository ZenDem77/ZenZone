import { FIFTH_LOOK, FRIEND_LOOKS } from '../data/friends.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { ResidentRenderer } from './ResidentRenderer.js';

const TAU = Math.PI * 2;
const AHEAD = { x: 0, y: 0 };

export class FriendRenderer {
  static figure(ctx, id, x, y, { face = 'calm', time = 0, speaking = false, gaze = AHEAD, scale = 1, stride = 0, glow = 0 } = {}) {
    const { radius } = RESIDENT_RULES;
    if (glow > 0) GlowDisc.render(ctx, x, y, radius * 3.4 * scale, FriendRenderer.light(id), glow);
    ctx.save();
    ctx.translate(x, y - Math.abs(Math.sin(stride)) * 4 * scale);
    ctx.rotate(Math.sin(stride) * 0.07);
    FriendRenderer.shadow(ctx, radius * scale);
    if (id === 'zen') FriendRenderer.fifth(ctx, radius * scale);
    else ResidentRenderer.figure(ctx, FRIEND_LOOKS[id], radius * scale, { face, time, speaking, gaze, side: 1 });
    ctx.restore();
  }

  static light(id) {
    return (FRIEND_LOOKS[id] ?? FIFTH_LOOK).light;
  }

  static shadow(ctx, radius) {
    ctx.save();
    ctx.globalAlpha *= 0.25;
    ctx.fillStyle = '#0a0814';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.9, radius, radius * 0.34, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  static fifth(ctx, radius) {
    const { coat, hood, trim, outline, clasp } = FIFTH_LOOK;
    const unit = radius / 24;
    ctx.save();
    ctx.scale(unit, unit);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hood;
    ctx.beginPath();
    ctx.moveTo(-21, 6);
    ctx.quadraticCurveTo(-25, -27, 0, -33);
    ctx.quadraticCurveTo(25, -27, 21, 6);
    ctx.quadraticCurveTo(0, 17, -21, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 7);
    ctx.quadraticCurveTo(0, 16, 18, 7);
    ctx.moveTo(0, -30);
    ctx.quadraticCurveTo(3, -10, 0, 10);
    ctx.stroke();
    FriendRenderer.halfClasp(ctx, 15, 9, 5, clasp);
    ctx.restore();
  }

  static halfClasp(ctx, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, Math.PI / 2, -Math.PI / 2);
    ctx.quadraticCurveTo(x - size * 0.7, y, x, y + size);
    ctx.fill();
  }

  static orb(ctx, id, x, y, { radius = 9, opacity = 1, calm = 0, time = 0 } = {}) {
    if (opacity <= 0) return;
    const color = FriendRenderer.light(id);
    const restless = (1 - calm) * Math.sin(time * 13) * 0.22;
    ctx.save();
    ctx.globalAlpha *= opacity;
    GlowDisc.render(ctx, x, y, radius * 5 * (1 + restless), color, 0.6);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha *= 0.7;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
