import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { Run } from '../world/Run.js';
import { Button } from './Button.js';
import { UiSounds } from './UiSounds.js';

export class SaveSlotCard {
  constructor(slot, x, y, width, height) {
    this.slot = slot;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.data = null;
    const { margin, bottom, height: buttonHeight } = CONFIG.menus.slotCard.deleteButton;
    this.deleteButton = new Button({ x: x + margin, y: y + height - bottom, width: width - margin * 2, height: buttonHeight, label: 'Delete', quiet: true, sound: null });
    this.notice = null;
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
    const { card, slotCard } = CONFIG.menus;
    const { icon, name, detail, notice } = slotCard;
    const hovered = selectable && this.contains(mouse);
    if (hovered) UiSounds.hover(`slot-${this.slot}`);
    const classDef = this.data ? getClass(this.data.classId) : null;
    const centerX = this.x + this.width / 2;

    ctx.fillStyle = hovered ? theme.panelHover : theme.panel;
    ctx.strokeStyle = hovered && classDef ? classDef.color : theme.outline;
    ctx.lineWidth = card.outlineWidth;
    ctx.globalAlpha = selectable ? 1 : slotCard.disabledOpacity;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, card.cornerRadius);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `bold ${slotCard.slot.size}px ${theme.font}`;
    ctx.fillText(`Slot ${this.slot}`, centerX, this.y + slotCard.slot.y);

    if (!this.data) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = `bold ${name.size}px ${theme.font}`;
      ctx.fillText('Empty', centerX, this.y + this.height / 2);
    } else {
      ctx.fillStyle = classDef.color;
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = card.outlineWidth;
      ctx.beginPath();
      ctx.arc(centerX, this.y + icon.y, icon.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = theme.text;
      ctx.font = `bold ${name.size}px ${theme.font}`;
      ctx.fillText(ClassSystem.nameFor(classDef, this.data.classPath), centerX, this.y + name.y);
      ctx.font = `${detail.size}px ${theme.font}`;
      ctx.fillText(`Level ${this.data.level}`, centerX, this.y + detail.rows[0]);
      ctx.fillText(`Difficulty: ${Run.difficultyName(this.data.difficulty)}`, centerX, this.y + detail.rows[1]);
      ctx.fillText(`Playtime ${Run.formatTime(this.data.playtime)}`, centerX, this.y + detail.rows[2]);
    }

    if (this.notice) {
      ctx.fillStyle = theme.danger;
      ctx.font = `bold ${notice.size}px ${theme.font}`;
      ctx.fillText(this.notice, centerX, this.y + this.height - (showDelete ? notice.aboveDelete : notice.bottom));
    }

    this.deleteButton.enabled = showDelete && this.data !== null;
    if (this.deleteButton.enabled) this.deleteButton.render(ctx, mouse);
  }
}
