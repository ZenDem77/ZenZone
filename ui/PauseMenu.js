import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { MENU_TEXT, PAUSE_TEXT } from '../data/menuText.js';
import { ClassLook } from '../render/ClassLook.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';
import { ComfortControl } from './ComfortControl.js';
import { MusicControl } from './MusicControl.js';
import { SaveLabel } from './saves/SaveLabel.js';
import { TextFit } from './TextFit.js';
import { ThemePanel } from './ThemePanel.js';
import { VolumeControl } from './VolumeControl.js';

export class PauseMenu {
  constructor() {
    const { width, height } = CONFIG.canvas;
    const { panel, button, volume, comfort } = this.settings;
    this.panel = { x: (width - panel.width) / 2, y: (height - panel.height) / 2, width: panel.width, height: panel.height };
    const createButton = (label, index, sound) => new Button({
      x: (width - button.width) / 2,
      y: this.panel.y + button.y + index * button.spacing,
      width: button.width,
      height: button.height,
      label,
      quiet: index > 0,
      sound,
    });
    this.resumeButton = createButton('Resume', 0, 'uiClose');
    this.tutorialButton = createButton('Tutorial', 1, 'uiOpen');
    this.saveButton = createButton('Save & Exit', 2, null);
    this.volumeControl = new VolumeControl(width / 2 + volume.right, this.panel.y + volume.y);
    this.musicControl = new MusicControl(width / 2 + volume.right, this.panel.y + volume.musicY);
    this.talks = false;
    this.comfortControl = new ComfortControl(width / 2, this.panel.y + comfort.y);
  }

  suit(classId) {
    const talks = getClass(classId)?.talks === true;
    if (talks === this.talks) return;
    this.talks = talks;
    this.comfortControl = new ComfortControl(CONFIG.canvas.width / 2, this.panel.y + this.settings.comfort.y, talks);
  }

  get settings() {
    return CONFIG.menus.pause;
  }

  get buttons() {
    return [this.resumeButton, this.tutorialButton, this.saveButton];
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse)) || this.volumeControl.contains(mouse) || this.musicControl.contains(mouse) || this.comfortControl.contains(mouse);
  }

  handleInput(input) {
    if (this.resumeButton.isClicked(input)) return 'resume';
    if (this.tutorialButton.isClicked(input)) return 'tutorial';
    if (this.saveButton.isClicked(input)) return 'save';
    return null;
  }

  render(ctx, { run, audio, saveFailed, leavesUnsaved, tutorialProgress }, mouse) {
    const simple = tutorialProgress.simpleMode;
    const { theme } = CONFIG;
    const { title, dividerY, unsaved } = this.settings;
    const { x, y, width, height } = this.panel;
    const centerX = x + width / 2;
    const pick = (entry) => TutorialText.pick(entry, simple);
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
    this.volumeControl.renderLabelled(ctx, audio, pick(MENU_TEXT.volume));
    this.musicControl.renderLabelled(ctx, audio, pick(MENU_TEXT.music));
    this.comfortControl.render(ctx, mouse, simple);
    this.resumeButton.label = pick(PAUSE_TEXT.resume);
    this.tutorialButton.label = pick(MENU_TEXT.tutorial);
    this.saveButton.label = pick(leavesUnsaved ? PAUSE_TEXT.leave : PAUSE_TEXT.saveExit);
    this.buttons.forEach((button) => button.render(ctx, mouse));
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
      `${run.difficultyName} · ${run.formattedPlaytime}`,
    ];
    ClassLook.renderIcon(ctx, getClass(run.classId), path, x + hero.x, y + hero.y, hero.radius);
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, SaveLabel.name(run.slot, run.name, simple), x + name.x, y + name.y, width - name.x - 30, name.size, { bold: true });
    ctx.fillStyle = theme.textMuted;
    lines.forEach((line, index) => TextFit.fillLine(ctx, line, x + name.x, y + detail.rows[index], width - name.x - 30, detail.size));
  }
}
