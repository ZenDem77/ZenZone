import { CONFIG } from '../data/config.js';
import { ShapePainter } from '../render/ShapePainter.js';
import { Arrow } from './Arrow.js';

export class Bow {
  constructor() {
    this.settings = CONFIG.classAttacks.ranged.bow;
    this.cycleStart = null;
    this.cycleLength = 0;
    this.drawing = false;
    this.charge = null;
    this.heavyRelease = null;
  }

  wear(style) {
    this.settings = { ...CONFIG.classAttacks.ranged.bow, ...style };
  }

  get heavySettings() {
    return CONFIG.classHeavy.ranged.bow;
  }

  get drawEnd() {
    return this.cycleStart + this.cycleLength * this.settings.drawShare;
  }

  get releaseEnd() {
    return this.drawEnd + this.cycleLength * this.settings.releaseShare;
  }

  get cycleEnd() {
    return this.cycleStart + this.cycleLength;
  }

  startDraw(clock, cycleLength) {
    this.cycleStart = clock;
    this.cycleLength = cycleLength;
    this.drawing = true;
  }

  cancel() {
    this.cycleStart = null;
    this.drawing = false;
  }

  isReadyToRelease(clock) {
    return this.drawing && clock >= this.drawEnd - CONFIG.loop.timeEpsilon;
  }

  release() {
    this.drawing = false;
  }

  setCharge(fraction) {
    this.charge = fraction;
  }

  chargedPose(fraction) {
    const { pullFrom, pullTo, bendFrom, bendTo } = this.heavySettings;
    const { maxScale } = CONFIG.classHeavy.ranged.arrow;
    return {
      pull: 1,
      bend: ((bendFrom + (bendTo - bendFrom) * fraction) * Math.PI) / 180,
      vibration: 0,
      nocked: true,
      pullDistance: pullFrom + (pullTo - pullFrom) * fraction,
      arrowScale: 1 + (maxScale - 1) * fraction,
    };
  }

  releaseHeavy(clock, fraction, strength = 1) {
    this.cancel();
    this.charge = null;
    this.heavyRelease = { at: clock, bend: this.chargedPose(fraction).bend, strength };
  }

  heavyReleasePose(clock) {
    const { overshootDegrees, settleDuration, snapShare, bounces, vibration } = this.heavySettings;
    const { strength } = this.heavyRelease;
    const elapsed = clock - this.heavyRelease.at;
    const progress = elapsed / settleDuration;
    const rest = (this.settings.restArcDegrees * Math.PI) / 180;
    const overshoot = ((overshootDegrees * Math.PI) / 180) * strength;
    const string = vibration.amplitude * strength * (1 - progress) * Math.sin(2 * Math.PI * vibration.frequency * elapsed);
    if (progress < snapShare) {
      const snap = 1 - (1 - progress / snapShare) ** 2;
      return { pull: 0, bend: this.heavyRelease.bend + (rest - overshoot - this.heavyRelease.bend) * snap, vibration: string };
    }
    const settle = (progress - snapShare) / (1 - snapShare);
    return { pull: 0, bend: rest - overshoot * (1 - settle) ** 2 * Math.cos(settle * bounces * Math.PI * 2), vibration: string };
  }

  pose(clock) {
    const { restArcDegrees, drawnArcDegrees, vibrateAmplitude, vibrateCycles } = this.settings;
    const rest = { pull: 0, bend: 0, vibration: 0 };
    if (this.charge !== null) return this.chargedPose(this.charge);
    if (this.heavyRelease && clock - this.heavyRelease.at < this.heavySettings.settleDuration) return this.heavyReleasePose(clock);
    if (this.cycleStart === null || clock >= this.cycleEnd) return rest;
    const span = (degrees) => (degrees * Math.PI) / 180;
    const bendBetween = (amount) => span(restArcDegrees) + (span(drawnArcDegrees) - span(restArcDegrees)) * amount;
    if (this.drawing || clock < this.drawEnd) {
      const pull = Math.min(1, (clock - this.cycleStart) / (this.drawEnd - this.cycleStart));
      return { pull, bend: bendBetween(pull), vibration: 0, nocked: this.drawing };
    }
    if (clock < this.releaseEnd) {
      const progress = (clock - this.drawEnd) / (this.releaseEnd - this.drawEnd);
      return { pull: 1 - progress, bend: bendBetween(1), vibration: 0 };
    }
    const settle = (clock - this.releaseEnd) / (this.cycleEnd - this.releaseEnd);
    const vibration = vibrateAmplitude * (1 - settle) * Math.sin(settle * vibrateCycles * Math.PI * 2);
    return { pull: 0, bend: bendBetween(1 - settle), vibration };
  }

  nockDistance(pose) {
    const bend = pose.bend || (this.settings.restArcDegrees * Math.PI) / 180;
    return this.settings.radius * Math.cos(bend / 2) - (pose.pullDistance ?? this.settings.drawPull * pose.pull) + pose.vibration;
  }

  arrowSpawn(x, y, angle) {
    const pose = { pull: 1, bend: (this.settings.drawnArcDegrees * Math.PI) / 180, vibration: 0 };
    const distance = this.nockDistance(pose) + Arrow.tailOffset;
    return { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
  }

  heavySpawn(x, y, angle, fraction) {
    const pose = this.chargedPose(fraction);
    const distance = this.nockDistance(pose) + Arrow.tailOffsetFor(pose.arrowScale);
    return { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
  }

  renderDecor(ctx, bend, clock) {
    const { radius, core, tips, grip } = this.settings;
    const unit = CONFIG.player.radius;
    if (core) {
      ctx.strokeStyle = core.color;
      ctx.lineWidth = core.width;
      ctx.stroke();
    }
    for (const side of [1, -1]) {
      ctx.save();
      ctx.scale(1, side);
      ctx.rotate(bend / 2);
      ctx.translate(radius, 0);
      ShapePainter.draw(ctx, tips, unit, clock);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(radius, 0);
    ShapePainter.draw(ctx, grip, unit, clock);
    ctx.restore();
  }

  render(ctx, x, y, angle, clock) {
    const { radius, thickness, stringWidth, color, stringColor, restArcDegrees } = this.settings;
    const pose = this.pose(clock);
    const bend = pose.bend || (restArcDegrees * Math.PI) / 180;
    const tipX = radius * Math.cos(bend / 2);
    const tipY = radius * Math.sin(bend / 2);
    const nockX = this.nockDistance({ ...pose, bend });

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = stringColor;
    ctx.lineWidth = stringWidth;
    ctx.beginPath();
    ctx.moveTo(tipX, -tipY);
    ctx.lineTo(nockX, 0);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = thickness + 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, radius, -bend / 2, bend / 2);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -bend / 2, bend / 2);
    ctx.stroke();
    this.renderDecor(ctx, bend, clock);
    ctx.restore();

    if (pose.nocked) {
      const scale = pose.arrowScale ?? 1;
      const offset = nockX + Arrow.tailOffsetFor(scale);
      Arrow.drawShape(ctx, x + Math.cos(angle) * offset, y + Math.sin(angle) * offset, angle, 1, scale);
    }
  }
}
