import { CONFIG } from '../../data/config.js';
import { SAVE_TEXT } from '../../data/menuText.js';
import { SaveSystem } from '../../systems/SaveSystem.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Run } from '../../world/Run.js';
import { Button } from '../Button.js';
import { Enlarged } from '../Enlarged.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { CloseButton } from '../character/CloseButton.js';
import { MenuLayout } from '../menu/MenuLayout.js';
import { SaveLabel } from './SaveLabel.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

export class DeletedPanel {
  constructor() {
    this.active = false;
    this.entries = [];
    const { width, height, padding, button, row } = this.settings;
    this.x = (CONFIG.canvas.width - width) / 2;
    this.y = (CONFIG.canvas.height - height) / 2;
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.closeButton.sound = 'uiClose';
    Object.assign(this.closeButton, MenuLayout.corner({ x: this.x, y: this.y, width }));
    this.restoreButtons = Array.from({ length: CONFIG.save.deletedLimit }, (_, index) => new Button({
      x: this.x + width - padding - button.width,
      y: this.y + row.y + index * row.height - button.height / 2,
      width: button.width,
      height: button.height,
      label: '',
      fontSize: button.fontSize,
      quiet: true,
      sound: null,
    }));
  }

  get settings() {
    return CONFIG.menus.deletedPanel;
  }

  get big() {
    return Enlarged.of('deleted');
  }

  get shownButtons() {
    return [...this.restoreButtons.slice(0, this.entries.length), this.closeButton];
  }

  open() {
    this.active = true;
    this.refresh();
  }

  refresh() {
    this.entries = SaveSystem.deletedSaves();
    const roomLeft = SaveSystem.emptySlot() !== null;
    this.restoreButtons.forEach((button) => { button.enabled = roomLeft; });
    if (this.entries.length === 0) this.active = false;
  }

  isHovering(mouse) {
    const point = this.big.toPage(mouse);
    return this.shownButtons.some((button) => button.isHovered(point));
  }

  update(screenInput) {
    const input = this.big.input(screenInput);
    if (input.wasPressed('Escape')) UiSounds.emit('uiClose');
    if (this.closeButton.isClicked(input) || input.wasPressed('Escape')) {
      this.active = false;
      return null;
    }
    const index = this.restoreButtons.slice(0, this.entries.length).findIndex((button) => button.isClicked(input));
    if (index < 0 || !this.restoreButtons[index].enabled) return null;
    const slot = SaveSystem.restoreDeleted(index);
    UiSounds.result(slot !== null, 'uiSuccess');
    this.refresh();
    return slot;
  }

  render(ctx, mouse, view) {
    if (this.active) this.big.render(ctx, mouse, (point) => this.renderBoard(ctx, point, view));
  }

  renderBoard(ctx, mouse, { simple, now }) {
    const { theme } = CONFIG;
    const { width, height, padding, title, hint, button, row } = this.settings;
    const pick = (entry, values) => TutorialText.pick(entry, simple, values);
    const centerX = CONFIG.canvas.width / 2;
    TouchTargets.clear();
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ThemePanel.board(ctx, this.x, this.y, width, height);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, pick(SAVE_TEXT.deletedTitle), centerX, this.y + title.y, width - padding * 2, title.size, { bold: true });
    ctx.fillStyle = theme.textMuted;
    TextFit.fillLine(ctx, pick(SAVE_TEXT.deletedHint, { deletedLimit: CONFIG.save.deletedLimit }), centerX, this.y + hint.y, width - padding * 2, hint.size);
    this.entries.forEach(({ slot, deletedAt, save }, index) => {
      const y = this.y + row.y + index * row.height;
      const textWidth = width - padding * 3 - button.width;
      ctx.textAlign = 'left';
      ctx.fillStyle = theme.text;
      TextFit.fillLine(ctx, SaveLabel.name(slot, save.name, simple), this.x + padding, y - row.lineGap, textWidth, row.nameSize, { bold: true });
      ctx.fillStyle = theme.textMuted;
      const deleted = pick(SAVE_TEXT.deletedAgo, { ago: SaveLabel.ago(deletedAt, now, simple) });
      TextFit.fillLine(ctx, `${SaveLabel.build(save)} · ${Run.formatTime(save.playtime)} · ${deleted}`, this.x + padding, y + row.lineGap, textWidth, row.detailSize);
      const restore = this.restoreButtons[index];
      restore.label = pick(restore.enabled ? SAVE_TEXT.restore : SAVE_TEXT.noRoom);
      restore.render(ctx, mouse);
    });
    this.closeButton.render(ctx, mouse);
    ctx.restore();
  }
}
