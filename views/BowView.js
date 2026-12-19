import { CONFIG } from '../data/config.js';
import { Arrow } from '../entities/Arrow.js';
import { ArrowView } from './ArrowView.js';

export class BowView {
  constructor(bow) {
    this.bow = bow;
  }

  render(ctx, x, y, angle, clock, arrowColor) {
    const { radius, thickness, stringWidth, color, stringColor, restArcDegrees } = this.bow.settings;
    const pose = this.bow.pose(clock);
    const bend = pose.bend || (restArcDegrees * Math.PI) / 180;
    const tipX = radius * Math.cos(bend / 2);
    const tipY = radius * Math.sin(bend / 2);
    const nockX = this.bow.nockDistance({ ...pose, bend });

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
      const scale = pose.arrowScale ?? 1;
      const offset = nockX + Arrow.tailOffsetFor(scale);
      ArrowView.drawShape(ctx, x + Math.cos(angle) * offset, y + Math.sin(angle) * offset, angle, arrowColor, 1, scale);
    }
  }
}
