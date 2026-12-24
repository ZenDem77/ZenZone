import { CONFIG } from '../data/config.js';
import { UiSounds } from './UiSounds.js';

export class VolumeControl {
  constructor(rightX, y, { step = CONFIG.audio.volumeStep, barWidth = CONFIG.menus.volume.barWidth, barGap = CONFIG.menus.volume.barGap } = {}) {
    this.step = step;
    this.barCount = Math.round(1 / step);
    const { iconSize, iconGap } = CONFIG.menus.volume;
    this.barWidth = barWidth;
    this.barGap = barGap;
    this.iconSize = iconSize;
    this.iconGap = iconGap;
    this.width = this.iconSize + this.iconGap + this.barCount * (this.barWidth + this.barGap);
    this.height = this.iconSize;
    this.x = rightX - this.width;
    this.y = y;
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width && point.y >= this.y && point.y <= this.y + this.height;
  }

  barX(index) {
    return this.x + this.iconSize + this.iconGap + index * (this.barWidth + this.barGap);
  }

  handleInput(input, audio) {
    let changed = false;
    if (input.wasPressed('KeyM')) {
      audio.toggleMute();
      changed = true;
    }
    if (input.wasPressed('Minus')) {
      audio.setVolume(audio.effectiveVolume - this.step);
      changed = true;
    }
    if (input.wasPressed('Equal')) {
      audio.setVolume(audio.effectiveVolume + this.step);
      changed = true;
    }
    changed = this.handleClick(input, audio) || changed;
    if (changed) UiSounds.emit('uiTick');
    return changed;
  }

  handleClick(input, audio) {
    if (!input.wasPressed('Mouse0') || !this.contains(input.mouse)) return false;
    if (input.mouse.x < this.x + this.iconSize + this.iconGap / 2) {
      audio.toggleMute();
    } else {
      const index = Math.floor((input.mouse.x - this.barX(0)) / (this.barWidth + this.barGap));
      audio.setVolume((Math.min(this.barCount - 1, Math.max(0, index)) + 1) * this.step);
    }
    return true;
  }

  renderLabelled(ctx, audio, label) {
    const { labelSize, labelGap } = CONFIG.menus.pause.volume;
    ctx.fillStyle = CONFIG.theme.text;
    ctx.font = `bold ${labelSize}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, this.x - labelGap, this.y + this.height / 2);
    this.render(ctx, audio);
  }

  render(ctx, audio) {
    const { theme } = CONFIG;
    const s = this.iconSize;
    ctx.save();
    ctx.fillStyle = theme.text;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + s * 0.35);
    ctx.lineTo(this.x + s * 0.3, this.y + s * 0.35);
    ctx.lineTo(this.x + s * 0.6, this.y + s * 0.1);
    ctx.lineTo(this.x + s * 0.6, this.y + s * 0.9);
    ctx.lineTo(this.x + s * 0.3, this.y + s * 0.65);
    ctx.lineTo(this.x, this.y + s * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.text;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (audio.muted) {
      ctx.moveTo(this.x + s * 0.72, this.y + s * 0.3);
      ctx.lineTo(this.x + s, this.y + s * 0.7);
      ctx.moveTo(this.x + s, this.y + s * 0.3);
      ctx.lineTo(this.x + s * 0.72, this.y + s * 0.7);
    } else {
      ctx.arc(this.x + s * 0.6, this.y + s / 2, s * 0.3, -Math.PI / 4, Math.PI / 4);
    }
    ctx.stroke();

    const filled = Math.round(audio.effectiveVolume * this.barCount);
    for (let i = 0; i < this.barCount; i++) {
      const barHeight = s * (0.35 + 0.65 * ((i + 1) / this.barCount));
      ctx.fillStyle = i < filled ? theme.accent : CONFIG.menus.volume.empty;
      ctx.fillRect(this.barX(i), this.y + s - barHeight, this.barWidth, barHeight);
    }
    ctx.restore();
  }
}
