import { CONFIG } from '../data/config.js';
import { Arrow } from './Arrow.js';

export class Bow {
  constructor() {
    this.settings = CONFIG.classAttacks.ranged.bow;
    this.cycleStart = null;
    this.cycleLength = 0;
    this.drawing = false;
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

  pose(clock) {
    const { restArcDegrees, drawnArcDegrees, vibrateAmplitude, vibrateCycles } = this.settings;
    const rest = { pull: 0, bend: 0, vibration: 0 };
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
    return this.settings.radius * Math.cos(bend / 2) - this.settings.drawPull * pose.pull + pose.vibration;
  }

  arrowSpawn(x, y, angle) {
    const pose = { pull: 1, bend: (this.settings.drawnArcDegrees * Math.PI) / 180, vibration: 0 };
    const distance = this.nockDistance(pose) + Arrow.tailOffset;
    return { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
  }

  render(ctx, x, y, angle, clock, arrowColor) {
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
    ctx.restore();

    if (pose.nocked) {
      const offset = nockX + Arrow.tailOffset;
      Arrow.drawShape(ctx, x + Math.cos(angle) * offset, y + Math.sin(angle) * offset, angle, arrowColor);
    }
  }
}
