import { CONFIG } from '../../data/config.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { UiSounds } from '../UiSounds.js';

export class Slider {
  constructor({ step }) {
    this.step = step;
    this.sliding = false;
    this.track = { x: 0, y: 0, width: 1, height: 0 };
    this.icon = { x: 0, y: 0, width: 0, height: 0 };
  }

  static inside({ x, y, width, height }, point) {
    return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
  }

  contains(point) {
    return Slider.inside(this.track, point) || Slider.inside(this.icon, point);
  }

  valueAt(x) {
    const { ends } = this.track;
    const share = (x - this.track.x - ends) / (this.track.width - ends * 2);
    return Math.round(Math.min(1, Math.max(0, share)) / this.step) * this.step;
  }

  pointFor(value) {
    const { x, y, width, height, ends } = this.track;
    return { x: x + ends + (width - ends * 2) * value, y: y + height / 2 };
  }

  handleInput(input, value, change, mute) {
    if (input.wasPressed('Mouse0') && Slider.inside(this.icon, input.mouse)) {
      UiSounds.emit('uiTick');
      mute();
      return;
    }
    if (input.wasPressed('Mouse0') && Slider.inside(this.track, input.mouse)) this.sliding = true;
    else this.sliding &&= input.isDown('Mouse0');
    if (!this.sliding) return;
    const next = this.valueAt(input.mouse.x);
    if (Math.abs(next - value) < this.step / 2) return;
    UiSounds.emit('uiTick');
    change(next);
  }

  render(ctx, { right, middle, value, muted, lit, size }) {
    const { theme } = CONFIG;
    const { outline, line, knob, glow, colors } = CONFIG.menus.controls;
    const { width, height, bar, knobRadius, icon, iconGap, number } = size.slider;
    this.track = { x: right - number - width, y: middle - height / 2, width, height, ends: knobRadius };
    this.icon = { x: this.track.x - iconGap - icon, y: middle - icon / 2, width: icon, height: icon };
    TouchTargets.add(this.icon);
    TouchTargets.add(this.track, { hold: true });
    const at = this.pointFor(value);
    ctx.save();
    ctx.lineWidth = line;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.roundRect(this.track.x, middle - bar / 2, width, bar, bar / 2);
    ctx.fillStyle = colors.off;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(this.track.x, middle - bar / 2, at.x - this.track.x, bar, bar / 2);
    ctx.fillStyle = colors.side;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(at.x, at.y, knobRadius, 0, Math.PI * 2);
    ctx.fillStyle = knob;
    ctx.fill();
    ctx.stroke();
    if (lit || this.sliding) {
      ctx.globalAlpha *= glow.opacity;
      ctx.strokeStyle = glow.color;
      ctx.lineWidth = glow.width;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    this.renderIcon(ctx, muted);
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${size.name}px ${theme.font}`;
    ctx.fillText(`${Math.round(value * 100)}`, right, middle + 1);
    ctx.restore();
  }

  renderIcon(ctx, muted) {
    const { x, y, width: s } = this.icon;
    ctx.fillStyle = CONFIG.theme.text;
    ctx.strokeStyle = CONFIG.theme.text;
    ctx.lineWidth = CONFIG.menus.controls.line;
    ctx.beginPath();
    [[0, 0.35], [0.3, 0.35], [0.6, 0.1], [0.6, 0.9], [0.3, 0.65], [0, 0.65]].forEach(([across, down], index) => {
      if (index === 0) ctx.moveTo(x + s * across, y + s * down);
      else ctx.lineTo(x + s * across, y + s * down);
    });
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    if (muted) {
      ctx.moveTo(x + s * 0.72, y + s * 0.35);
      ctx.lineTo(x + s, y + s * 0.65);
      ctx.moveTo(x + s, y + s * 0.35);
      ctx.lineTo(x + s * 0.72, y + s * 0.65);
    } else {
      ctx.arc(x + s * 0.6, y + s / 2, s * 0.3, -Math.PI / 4, Math.PI / 4);
    }
    ctx.stroke();
  }
}
