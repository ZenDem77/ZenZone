import { CONFIG } from '../data/config.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { TOUCH_TEXT } from '../data/touch.js';
import { getClass } from '../data/classes.js';
import { ARENA_TEXT } from '../data/arenaText.js';
import { MENU_TEXT, PAUSE_TEXT } from '../data/menuText.js';
import { ClassLook } from '../render/ClassLook.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';
import { SaveLabel } from './saves/SaveLabel.js';
import { TextFit } from './TextFit.js';
import { WorldName } from './WorldName.js';
import { ThemePanel } from './ThemePanel.js';
import { SettingsPanel } from './settings/SettingsPanel.js';

export class PauseMenu {
  constructor(game) {
    this.settingsPanel = new SettingsPanel(game);
    this.withLeave = false;
    this.side = null;
    this.build();
  }

  get leavable() {
    return this.withLeave;
  }

  set leavable(value) {
    this.withLeave = value;
    this.build();
  }

  attach(side) {
    this.side = side;
    this.build();
  }

  build() {
    this.touch = TouchMode.on;
    const { width, height } = CONFIG.canvas;
    const { panel, button } = this.settings;
    const side = this.side?.constructor.size();
    const across = panel.width + (side ? side.apart + side.width : 0);
    this.panel = { x: (width - across) / 2, y: (height - panel.height) / 2, width: panel.width, height: panel.height };
    this.sidePlace = side ? { x: this.panel.x + panel.width + side.apart, y: (height - side.height) / 2, width: side.width, height: side.height } : null;
    const createButton = (label, index, sound) => new Button({
      x: this.panel.x + (panel.width - button.width) / 2,
      y: this.panel.y + button.y + index * button.spacing,
      width: button.width,
      height: button.height,
      label,
      fontSize: button.fontSize,
      quiet: index > 0,
      sound,
    });
    this.resumeButton = createButton('Resume', 0, 'uiClose');
    this.settingsButton = createButton('Settings', 1, 'uiOpen');
    this.tutorialButton = createButton('Tutorial', 2, 'uiOpen');
    this.leaveButton = createButton('Leave', 3, 'uiClose');
    this.saveButton = createButton('Save & Exit', this.leavable ? 4 : 3, null);
  }

  open() {
    this.settingsPanel.close();
    this.suit();
  }

  suit() {
    if (this.touch !== TouchMode.on) this.build();
  }

  get settings() {
    const settings = TouchMode.fit(CONFIG.menus.pause);
    if (!this.leavable) return settings;
    const { panel, button, unsaved } = settings.leavable;
    return { ...settings, panel: { ...settings.panel, ...panel }, button: { ...settings.button, ...button }, unsaved: { ...settings.unsaved, ...unsaved } };
  }

  get buttons() {
    return [this.resumeButton, this.settingsButton, this.tutorialButton, ...(this.leavable ? [this.leaveButton] : []), this.saveButton];
  }

  isHovering(mouse) {
    if (this.settingsPanel.active) return this.settingsPanel.isHovering(mouse);
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    this.settingsPanel.desk.handleKeys(input);
    if (this.settingsButton.isClicked(input)) this.settingsPanel.open();
    if (this.resumeButton.isClicked(input)) return 'resume';
    if (this.tutorialButton.isClicked(input)) return 'tutorial';
    if (this.leavable && this.leaveButton.isClicked(input)) return 'leave';
    if (this.saveButton.isClicked(input)) return 'save';
    return null;
  }

  render(ctx, { run, saveFailed, leavesUnsaved, tutorialProgress }, mouse) {
    const simple = tutorialProgress.simpleMode;
    const { theme } = CONFIG;
    const { title, dividerY, unsaved } = this.settings;
    const { x, y, width, height } = this.panel;
    const centerX = x + width / 2;
    const pick = (entry) => TutorialText.pick(entry, simple);
    if (this.settingsPanel.active) {
      this.settingsPanel.render(ctx, mouse);
      return;
    }
    TouchTargets.clear();
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ThemePanel.board(ctx, x, y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${title.size}px ${theme.font}`;
    ctx.fillText(pick(PAUSE_TEXT.title), centerX, y + title.y);
    this.renderHero(ctx, run, simple);
    ThemePanel.divider(ctx, centerX, y + dividerY, width - 80);
    this.resumeButton.label = pick(PAUSE_TEXT.resume);
    this.settingsButton.label = pick(MENU_TEXT.settings);
    this.tutorialButton.label = pick(MENU_TEXT.tutorial);
    this.leaveButton.label = pick(ARENA_TEXT.leaveWater);
    this.saveButton.label = pick(leavesUnsaved ? PAUSE_TEXT.leave : PAUSE_TEXT.saveExit);
    this.buttons.forEach((button) => button.render(ctx, mouse));
    this.side?.render(ctx, this.sidePlace, simple);
    if (TouchMode.on && !saveFailed) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.textMuted;
      TextFit.fillLine(ctx, pick(TOUCH_TEXT.pinch), centerX, y + unsaved.y, width - 60, unsaved.size + 3, {});
    }
    if (saveFailed) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.danger;
      TextFit.fillLine(ctx, pick(PAUSE_TEXT.unsaved), centerX, y + unsaved.y, width - 60, unsaved.size, { bold: true });
    }
    ctx.restore();
  }

  renderHero(ctx, run, simple) {
    const { theme } = CONFIG;
    const { hero, name, detail } = this.settings;
    const { x, y, width } = this.panel;
    const { path, level } = run.player;
    const lines = [
      SaveLabel.build({ classId: run.classId, classPath: path, level }),
      `${WorldName.line(run.difficulty, simple)} · ${run.formattedPlaytime}`,
    ];
    ClassLook.renderIcon(ctx, getClass(run.classId), path, x + hero.x, y + hero.y, hero.radius);
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, SaveLabel.name(run.slot, run.name, simple), x + name.x, y + name.y, width - name.x - 30, name.size, { bold: true });
    ctx.fillStyle = theme.textMuted;
    lines.forEach((line, index) => TextFit.fillLine(ctx, line, x + name.x, y + detail.rows[index], width - name.x - 30, detail.size));
  }
}
