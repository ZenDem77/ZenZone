import { CONFIG } from '../data/config.js';
import { ItemIcon } from '../ui/ItemIcon.js';

export class DropView {
  constructor(drop) {
    this.drop = drop;
  }

  visible() {
    const { lifetime, blinkTime, blinkRate } = this.drop.settings;
    const remaining = lifetime - this.drop.age;
    if (remaining > blinkTime) return true;
    return Math.floor(remaining * blinkRate * 2) % 2 === 0;
  }

  render(ctx) {
    if (!this.visible()) return;
    const settings = this.drop.settings;
    const bob = this.drop.landed && !this.drop.magnetized ? Math.sin(this.drop.age * settings.bob.rate * Math.PI * 2) * settings.bob.height : 0;
    const y = this.drop.y - this.drop.height - bob;
    ctx.save();
    ctx.globalAlpha = settings.shadowOpacity;
    ctx.fillStyle = settings.outline;
    ctx.beginPath();
    ctx.ellipse(this.drop.x, this.drop.y + this.drop.radius * 0.6, this.drop.radius * 0.9, this.drop.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ItemIcon.draw(ctx, this.drop.item, this.drop.x, y, this.drop.radius);
    if (this.drop.count > 1) this.renderCount(ctx, y);
    ctx.restore();
  }

  renderCount(ctx, y) {
    const { countLabel, outline } = this.drop.settings;
    ctx.font = `bold ${countLabel.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = countLabel.outlineWidth;
    ctx.strokeStyle = outline;
    ctx.fillStyle = CONFIG.theme.text;
    const label = `x${this.drop.count}`;
    ctx.strokeText(label, this.drop.x, y - this.drop.radius - countLabel.offset);
    ctx.fillText(label, this.drop.x, y - this.drop.radius - countLabel.offset);
  }
}
