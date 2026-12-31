import { CONFIG } from '../../data/config.js';
import { FrameRate } from '../../systems/FrameRate.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { UiSounds } from '../UiSounds.js';

export class Switch {
  constructor({ sides = null } = {}) {
    this.sides = sides;
    this.slid = null;
    this.area = { x: 0, y: 0, width: 0, height: 0 };
  }

  static get colors() {
    return CONFIG.menus.controls.colors;
  }

  static draw(ctx, { x, y, width, height }, share, { on = Switch.colors.on, off = Switch.colors.off, lit = false } = {}) {
    const { knob, outline, line, inset, glow } = CONFIG.menus.controls;
    const radius = height / 2;
    const reach = radius - inset;
    const at = x + radius + (width - height) * share;
    ctx.save();
    ctx.lineWidth = line;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = off;
    ctx.fill();
    ctx.save();
    ctx.globalAlpha *= share;
    ctx.fillStyle = on;
    ctx.fill();
    ctx.restore();
    ctx.stroke();
    if (lit) {
      ctx.save();
      ctx.globalAlpha *= glow.opacity;
      ctx.strokeStyle = glow.color;
      ctx.lineWidth = glow.width;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(at, y + radius, reach, 0, Math.PI * 2);
    ctx.fillStyle = knob;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  slide(on) {
    const goal = on ? 1 : 0;
    this.slid = this.slid === null ? goal : this.slid + (goal - this.slid) * FrameRate.eased(CONFIG.menus.controls.ease);
    if (Math.abs(goal - this.slid) < 0.01) this.slid = goal;
    return this.slid;
  }

  contains(point) {
    const { x, y, width, height } = this.area;
    return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
  }

  handleInput(input, value, change) {
    if (!input.wasPressed('Mouse0') || !this.contains(input.mouse)) return;
    UiSounds.emit('uiToggle');
    change(!value);
  }

  render(ctx, { right, middle, area, value, lit, size }) {
    const { width, height, sideSize, sideGap } = size.switch;
    const { colors } = Switch;
    this.area = area;
    TouchTargets.add(area);
    const share = this.slide(value);
    const [before, after] = this.sides ?? [];
    ctx.save();
    ctx.font = `bold ${sideSize}px ${CONFIG.theme.font}`;
    ctx.textBaseline = 'middle';
    const room = this.sides ? ctx.measureText(after).width + sideGap : 0;
    const box = { x: right - room - width, y: middle - height / 2, width, height };
    Switch.draw(ctx, box, share, { off: this.sides ? colors.side : colors.off, on: this.sides ? colors.side : colors.on, lit });
    if (this.sides) {
      ctx.textAlign = 'right';
      ctx.fillStyle = value ? CONFIG.theme.textMuted : CONFIG.theme.text;
      ctx.fillText(before, box.x - sideGap, middle);
      ctx.textAlign = 'left';
      ctx.fillStyle = value ? CONFIG.theme.text : CONFIG.theme.textMuted;
      ctx.fillText(after, box.x + width + sideGap, middle);
    }
    ctx.restore();
  }
}
