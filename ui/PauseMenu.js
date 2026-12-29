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

const OPTIONS = ['resume', 'settings', 'tutorial', 'save'];
const SOUNDS = { resume: 'uiClose', retry: 'uiPress', settings: 'uiOpen', tutorial: 'uiOpen', leave: 'uiClose', save: null };
const LABELS = { resume: PAUSE_TEXT.resume, retry: ARENA_TEXT.retry, settings: MENU_TEXT.settings, tutorial: MENU_TEXT.tutorial, leave: ARENA_TEXT.leaveWater, save: PAUSE_TEXT.saveExit };

export class PauseMenu {
  constructor(game) {
    this.settingsPanel = new SettingsPanel(game);
    this.shown = OPTIONS;
    this.side = null;
    this.build();
  }

  get options() {
    return this.shown;
  }

  set options(ids) {
    this.shown = ids;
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
    this.buttons = this.options.map((action, index) => Object.assign(new Button({
      x: this.panel.x + (panel.width - button.width) / 2,
      y: this.panel.y + button.y + index * button.spacing,
      width: button.width,
      height: button.height,
      label: '',
      fontSize: button.fontSize,
      quiet: index > 0,
      sound: SOUNDS[action],
    }), { action }));
  }

  open() {
    this.settingsPanel.close();
    this.suit();
  }

  suit() {
    if (this.touch !== TouchMode.on) this.build();
  }

  get settings() {
    return TouchMode.fit(CONFIG.menus.pause);
  }

  button(id) {
    return this.buttons.find(({ action }) => action === id);
  }

  isHovering(mouse) {
    if (this.settingsPanel.active) return this.settingsPanel.isHovering(mouse);
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    this.settingsPanel.desk.handleKeys(input);
    const action = this.buttons.find((button) => button.isClicked(input))?.action ?? null;
    if (action !== 'settings') return action;
    this.settingsPanel.open();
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
    this.buttons.forEach((button) => {
      button.label = pick(button.action === 'save' && leavesUnsaved ? PAUSE_TEXT.leave : LABELS[button.action]);
      button.render(ctx, mouse);
    });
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
