import { RESIDENTS } from '../../data/residents.js';
import { ResidentRenderer } from '../../render/ResidentRenderer.js';
import { StoryProgress } from '../../systems/StoryProgress.js';

const CELL = 256;

export class MorningCast {
  constructor(stage, run) {
    this.stage = stage;
    this.folk = StoryProgress.guests(run).map((id) => RESIDENTS.find((resident) => resident.id === id));
  }

  static canvas(width, height = width) {
    return Object.assign(document.createElement('canvas'), { width, height });
  }

  static clean(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return ctx;
  }

  drawZen(ctx, radius, dip = 0) {
    const { stage } = this;
    ctx.save();
    ctx.scale(radius / stage.boss.radius, radius / stage.boss.radius);
    stage.zen(ctx, { face: dip > 0.25 ? 'zenLaugh' : 'zenPeace', at: { x: 0, y: 0 }, look: { x: 0, y: 0.2 + dip }, shade: 0 });
    ctx.restore();
  }

  drawCompanion(ctx, radius, pose) {
    const scale = radius / 13;
    ctx.save();
    ctx.scale(scale, scale);
    this.stage.companion(ctx, { x: 0, y: -Math.sin(this.stage.time * 2.1) * 4, face: pose.face, look: pose.look, tilt: (pose.tilt ?? 0) + Math.sin(this.stage.time * 26) * 0.09 * pose.laugh });
    ctx.restore();
  }

  drawFolk(ctx, index, radius) {
    const spec = this.folk[index];
    const middle = (this.folk.length - 1) / 2;
    ResidentRenderer.figure(ctx, { ...spec, tool: 'none' }, radius * (spec.size ?? 1), { face: 'relieved', time: 0.4, speaking: false, gaze: { x: Math.sign(middle - index) * 1.2, y: 0.6 }, side: 1 });
  }

  paintZen(canvas, dip) {
    const ctx = MorningCast.clean(canvas);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    this.drawZen(ctx, canvas.width * 0.36, dip);
    return canvas;
  }

  paintCompanion(canvas, pose) {
    const ctx = MorningCast.clean(canvas);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    this.drawCompanion(ctx, canvas.width * 0.16, pose);
    return canvas;
  }

  paintFolk() {
    const canvas = MorningCast.canvas(CELL * this.folk.length, CELL);
    const ctx = MorningCast.clean(canvas);
    this.folk.forEach((_, index) => {
      ctx.save();
      ctx.translate(CELL * (index + 0.5), CELL * 0.6);
      this.drawFolk(ctx, index, CELL * 0.27);
      ctx.restore();
    });
    return canvas;
  }
}
