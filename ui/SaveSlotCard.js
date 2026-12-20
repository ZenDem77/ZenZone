import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { Run } from '../world/Run.js';
import { Button } from './Button.js';

export class SaveSlotCard {
  constructor(slot, x, y, width, height) {
    this.slot = slot;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.data = null;
    this.deleteButton = new Button({ x: x + 30, y: y + height - 60, width: width - 60, height: 40, label: 'Delete' });
    this.notice = null;
    this.title = null;
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width
      && point.y >= this.y && point.y <= this.y + this.height
      && !(this.deleteButton.enabled && this.deleteButton.contains(point));
  }

  isClicked(input) {
    return input.wasPressed('Mouse0') !== null && this.contains(input.mouse);
  }

  render(ctx, mouse, { selectable, showDelete }) {
    const { theme } = CONFIG;
    const hovered = selectable && this.contains(mouse);
    const classDef = this.data ? getClass(this.data.classId) : null;
    const centerX = this.x + this.width / 2;

    ctx.fillStyle = hovered ? theme.panelHover : theme.panel;
    ctx.strokeStyle = hovered && classDef ? classDef.color : theme.outline;
    ctx.lineWidth = 4;
    ctx.globalAlpha = selectable ? 1 : 0.6;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 12);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `bold 18px ${theme.font}`;
    ctx.fillText(this.title ?? `Slot ${this.slot}`, centerX, this.y + 30);

    if (!this.data) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = `bold 26px ${theme.font}`;
      ctx.fillText('Empty', centerX, this.y + this.height / 2);
    } else {
      ctx.fillStyle = classDef.color;
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(centerX, this.y + 80, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = theme.text;
      ctx.font = `bold 26px ${theme.font}`;
      ctx.fillText(classDef.name, centerX, this.y + 130);
      ctx.font = `18px ${theme.font}`;
      ctx.fillText(`Level ${this.data.level}`, centerX, this.y + 162);
      ctx.fillText(`Difficulty: ${Run.difficultyName(this.data.difficulty)}`, centerX, this.y + 188);
      ctx.fillText(`Playtime ${Run.formatTime(this.data.playtime)}`, centerX, this.y + 214);
    }

    if (this.notice) {
      ctx.fillStyle = theme.danger;
      ctx.font = `bold 16px ${theme.font}`;
      ctx.fillText(this.notice, centerX, this.y + this.height - (showDelete ? 78 : 30));
    }

    this.deleteButton.enabled = showDelete && this.data !== null;
    if (this.deleteButton.enabled) this.deleteButton.render(ctx, mouse);
  }
}
