import { RESIDENT_RULES, RESIDENT_VIEW } from '../data/settlements.js';
import { CONFIG } from '../data/config.js';
import { FaceRenderer } from './FaceRenderer.js';
import { MoodRenderer } from './MoodRenderer.js';

const TAU = Math.PI * 2;

export class ResidentRenderer {
  static render(ctx, resident) {
    const { x, y, radius, activity, walking, stride, angle } = resident;
    const { shadow, step, gaze } = RESIDENT_VIEW;
    const pose = walking ? { x: 0, y: -Math.abs(Math.sin(stride * step.rate)) * step.lift, turn: Math.sin(stride * step.rate) * step.lean, width: 1, height: 1 } : activity.pose();
    ctx.save();
    ctx.globalAlpha = shadow.opacity;
    ctx.fillStyle = shadow.color;
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.85, radius, radius * 0.36, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x + pose.x, y + pose.y);
    ctx.rotate(pose.turn);
    ctx.scale(pose.width, pose.height);
    const look = { x: Math.cos(angle) * gaze, y: Math.sin(angle) * gaze * 0.6 };
    ResidentRenderer.figure(ctx, resident.spec, radius, { face: walking ? 'calm' : activity.settings.face, time: activity.age, speaking: !walking && activity.speaking, gaze: look, side: Math.cos(angle) < 0 ? -1 : 1 });
    ctx.restore();
    const { bubble } = activity.settings;
    if (walking || !bubble) return;
    ctx.save();
    ctx.translate(x + radius * 0.75, y - radius - CONFIG.enemyView.mood.lift - 8);
    MoodRenderer[bubble](ctx, activity);
    ctx.restore();
  }

  static figure(ctx, spec, radius, { face, time, speaking, gaze, side }) {
    const { outline, outlineWidth, skin, faceScale } = RESIDENT_VIEW;
    const unit = radius / RESIDENT_RULES.radius;
    ctx.save();
    ctx.scale(unit, unit);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
    if (ResidentRenderer.isBehind(spec.hat)) ResidentRenderer[`${spec.hat}Hat`](ctx, spec);
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(0, 0, RESIDENT_RULES.radius, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin[spec.skin];
    ctx.beginPath();
    ctx.ellipse(gaze.x * 0.5, -1 + gaze.y * 0.5, 17, 15.5, 0, 0, TAU);
    ctx.fill();
    FaceRenderer.render(ctx, face, 0, -1, RESIDENT_RULES.radius * faceScale, { time, speaking: speaking || face === 'happy', gaze, look: { ink: outline } });
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
    if (!ResidentRenderer.isBehind(spec.hat)) ResidentRenderer[`${spec.hat}Hat`](ctx, spec);
    if (spec.tool !== 'none') {
      ctx.translate(side * 25, 6);
      ctx.scale(side, 1);
      ResidentRenderer[`${spec.tool}Tool`](ctx, spec);
    }
    ctx.restore();
  }

  static isBehind(hat) {
    return hat === 'hood';
  }

  static shape(ctx, color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  static dome(ctx, color, y, width, height) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, y, width, height, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  static oval(ctx, color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  static stick(ctx, color, from, to, width) {
    const { outline, outlineWidth } = RESIDENT_VIEW;
    for (const [paint, size] of [[outline, width + outlineWidth * 1.6], [color, width]]) {
      ctx.strokeStyle = paint;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.lineTo(...to);
      ctx.stroke();
    }
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
  }

  static crownHat(ctx) {
    ResidentRenderer.shape(ctx, RESIDENT_VIEW.gold, [[-14, -15], [-17, -33], [-8, -25], [0, -38], [8, -25], [17, -33], [14, -15]]);
  }

  static helmetHat(ctx) {
    ResidentRenderer.dome(ctx, RESIDENT_VIEW.metal, -9, 21, 21);
    ResidentRenderer.shape(ctx, RESIDENT_VIEW.metalDark, [[-3, -30], [3, -30], [3, -5], [-3, -5]]);
  }

  static bandanaHat(ctx, { color }) {
    ResidentRenderer.shape(ctx, color, [[17, -14], [30, -20], [28, -6]]);
    ResidentRenderer.dome(ctx, color, -10, 20, 15);
  }

  static strawHat(ctx) {
    const { gold, wood } = RESIDENT_VIEW;
    ResidentRenderer.dome(ctx, gold, -16, 15, 17);
    ResidentRenderer.oval(ctx, gold, 0, -15, 31, 7);
    ctx.strokeStyle = wood;
    ctx.beginPath();
    ctx.moveTo(-13, -20);
    ctx.lineTo(13, -20);
    ctx.stroke();
    ctx.strokeStyle = RESIDENT_VIEW.outline;
  }

  static capHat(ctx, { color }) {
    ResidentRenderer.dome(ctx, color, -11, 20, 17);
    ResidentRenderer.oval(ctx, color, 11, -11, 15, 4.5);
    ResidentRenderer.oval(ctx, RESIDENT_VIEW.paper, 0, -29, 4.5, 4.5);
  }

  static wizardHat(ctx, { color }) {
    ResidentRenderer.shape(ctx, color, [[-15, -14], [-3, -44], [12, -50], [7, -38], [15, -14]]);
    ResidentRenderer.oval(ctx, color, 0, -14, 28, 6);
  }

  static hoodHat(ctx, { color }) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-26, 14);
    ctx.quadraticCurveTo(-32, -26, 0, -38);
    ctx.quadraticCurveTo(32, -26, 26, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  static furHat(ctx, { color }) {
    ResidentRenderer.dome(ctx, color, -14, 18, 18);
    for (const x of [-16, -8, 0, 8, 16]) ResidentRenderer.oval(ctx, RESIDENT_VIEW.paper, x, -13 - (16 - Math.abs(x)) * 0.12, 6, 6);
  }

  static turbanHat(ctx, { color }) {
    ResidentRenderer.oval(ctx, RESIDENT_VIEW.paper, 0, -19, 21, 12);
    ctx.beginPath();
    ctx.moveTo(-18, -15);
    ctx.quadraticCurveTo(0, -18, 14, -28);
    ctx.moveTo(18, -15);
    ctx.quadraticCurveTo(2, -20, -12, -28);
    ctx.stroke();
    ResidentRenderer.oval(ctx, color, 0, -20, 4.5, 5.5);
  }

  static spearTool(ctx) {
    const { wood, metal } = RESIDENT_VIEW;
    ResidentRenderer.stick(ctx, wood, [0, 18], [0, -38], 4);
    ResidentRenderer.shape(ctx, metal, [[-6, -38], [0, -56], [6, -38]]);
  }

  static staffTool(ctx) {
    const { wood, gold } = RESIDENT_VIEW;
    ResidentRenderer.stick(ctx, wood, [0, 18], [0, -34], 4);
    ResidentRenderer.oval(ctx, gold, 0, -40, 7, 7);
  }

  static hammerTool(ctx) {
    const { wood, metalDark } = RESIDENT_VIEW;
    ResidentRenderer.stick(ctx, wood, [0, 12], [0, -18], 4);
    ResidentRenderer.shape(ctx, metalDark, [[-10, -28], [12, -28], [12, -14], [-10, -14]]);
  }

  static basketTool(ctx) {
    const { wood, gold } = RESIDENT_VIEW;
    ctx.beginPath();
    ctx.arc(0, 3, 11, Math.PI, 0);
    ctx.stroke();
    ResidentRenderer.oval(ctx, '#c4504a', -4, 1, 5, 5);
    ResidentRenderer.oval(ctx, gold, 5, 1, 5, 5);
    ResidentRenderer.shape(ctx, wood, [[-13, 3], [13, 3], [9, 16], [-9, 16]]);
  }

  static bookTool(ctx) {
    ResidentRenderer.shape(ctx, RESIDENT_VIEW.wood, [[-10, -6], [11, -10], [13, 9], [-8, 13]]);
    ResidentRenderer.shape(ctx, RESIDENT_VIEW.paper, [[-6, -3], [8, -6], [9, 5], [-5, 8]]);
  }

  static lanternTool(ctx) {
    const { wood, glow } = RESIDENT_VIEW;
    ctx.beginPath();
    ctx.arc(0, -6, 6, Math.PI, 0);
    ctx.stroke();
    ResidentRenderer.shape(ctx, glow, [[-7, -6], [7, -6], [8, 10], [-8, 10]]);
    ResidentRenderer.shape(ctx, wood, [[-9, 10], [9, 10], [9, 14], [-9, 14]]);
  }

  static axeTool(ctx) {
    const { wood, metal } = RESIDENT_VIEW;
    ResidentRenderer.stick(ctx, wood, [0, 16], [0, -24], 4);
    ResidentRenderer.shape(ctx, metal, [[0, -26], [14, -31], [16, -10], [0, -14]]);
  }

  static pickaxeTool(ctx) {
    const { wood, metalDark } = RESIDENT_VIEW;
    ResidentRenderer.stick(ctx, wood, [0, 16], [0, -22], 4);
    ResidentRenderer.shape(ctx, metalDark, [[-17, -14], [0, -28], [17, -14], [0, -20]]);
  }

  static rodTool(ctx) {
    const { wood, paper, outline, outlineWidth } = RESIDENT_VIEW;
    ResidentRenderer.stick(ctx, wood, [-3, 14], [16, -40], 3);
    ctx.strokeStyle = paper;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(16, -40);
    ctx.quadraticCurveTo(28, -20, 25, 6);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
  }
}
