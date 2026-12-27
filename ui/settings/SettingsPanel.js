import { CONFIG } from '../../data/config.js';
import { MENU_TEXT } from '../../data/menuText.js';
import { SETTINGS_ROWS, SETTINGS_TABS } from '../../data/settingsMenu.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Button } from '../Button.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { Choice } from './Choice.js';
import { SettingsDesk } from './SettingsDesk.js';
import { Slider } from './Slider.js';
import { Switch } from './Switch.js';

export class SettingsPanel {
  constructor(game) {
    this.game = game;
    this.desk = new SettingsDesk(game);
    this.active = false;
    this.tab = SETTINGS_TABS[0].id;
    this.tabs = new Choice({ options: SETTINGS_TABS.map(({ id, name }) => ({ value: id, name })) });
    const steps = { volume: CONFIG.audio.volumeStep, music: CONFIG.audio.musicStep };
    const make = { switch: (row) => new Switch(row), choice: (row) => new Choice(row), slider: (row, id) => new Slider({ step: steps[id] }) };
    this.controls = Object.fromEntries(Object.entries(SETTINGS_ROWS).map(([id, row]) => [id, make[row.control](row, id)]));
    this.doneButton = new Button({ x: 0, y: 0, width: 0, height: 0, label: '', sound: null });
    this.place();
  }

  get settings() {
    return TouchMode.fit(CONFIG.menus.settings);
  }

  get simple() {
    return this.game.tutorialProgress.simpleMode;
  }

  get rows() {
    return this.desk.rows(this.tab);
  }

  place() {
    const { width, height, done } = this.settings;
    const { canvas } = CONFIG;
    this.panel = { x: (canvas.width - width) / 2, y: (canvas.height - height) / 2, width, height };
    Object.assign(this.doneButton, { x: (canvas.width - done.width) / 2, y: this.panel.y + height - done.bottom - done.height, width: done.width, height: done.height, fontSize: done.fontSize });
  }

  rowRect(index) {
    const { x, y, width } = this.panel;
    const { padding, row } = this.settings;
    return { x: x + padding, y: y + row.y + index * row.height, width: width - padding * 2, height: row.height };
  }

  open(tab = this.tab) {
    this.tab = tab;
    this.active = true;
  }

  close() {
    this.active = false;
  }

  isHovering(mouse) {
    return this.doneButton.isHovered(mouse) || this.tabs.contains(mouse) || this.rows.some((id) => this.controls[id].contains(mouse));
  }

  update(input) {
    this.place();
    this.desk.handleKeys(input);
    this.rows.forEach((id) => this.controls[id].handleInput(input, this.desk.get(id), (value) => this.desk.set(id, value), () => this.desk.mute(id)));
    this.tabs.handleInput(input, this.tab, (tab) => { this.tab = tab; });
    if (!this.doneButton.isClicked(input) && !input.wasPressed('Escape')) return;
    UiSounds.emit('uiClose');
    this.close();
  }

  render(ctx, mouse) {
    if (!this.active) return;
    this.place();
    const { theme, canvas } = CONFIG;
    const { title, tabs, padding } = this.settings;
    const { x, y, width, height } = this.panel;
    TouchTargets.clear();
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ThemePanel.board(ctx, x, y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${title.size}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(MENU_TEXT.settings, this.simple), canvas.width / 2, y + title.y);
    this.tabs.draw(ctx, { x: x + padding, y: y + tabs.y, width: width - padding * 2, height: tabs.height }, { value: this.tab, mouse, simple: this.simple, fontSize: tabs.fontSize });
    this.rows.forEach((id, index) => this.renderRow(ctx, id, this.rowRect(index), index, mouse));
    this.doneButton.label = TutorialText.pick(MENU_TEXT.done, this.simple);
    this.doneButton.render(ctx, mouse);
    ctx.restore();
  }

  renderRow(ctx, id, area, index, mouse) {
    const { theme } = CONFIG;
    const { name, note, row, room } = this.settings;
    const control = this.controls[id];
    const middle = area.y + area.height / 2;
    if (index > 0) {
      ctx.save();
      ctx.globalAlpha = row.lineOpacity;
      ctx.fillStyle = theme.accent;
      ctx.fillRect(area.x, area.y, area.width, 1);
      ctx.restore();
    }
    const left = area.width - room[SETTINGS_ROWS[id].control];
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, TutorialText.pick(SETTINGS_ROWS[id].name, this.simple), area.x, middle - name.lift, left, name.size, { bold: true });
    ctx.fillStyle = theme.textMuted;
    TextFit.fillLine(ctx, this.desk.note(id, this.simple), area.x, middle + note.drop, left, note.size);
    const lit = control.contains(mouse) && (!TouchMode.on || TouchMode.pressing);
    control.render(ctx, { right: area.x + area.width, middle, area, value: this.desk.get(id), muted: this.desk.values[id].muted?.() ?? false, lit, mouse, simple: this.simple, size: { ...this.settings.controls, name: name.size } });
  }
}
