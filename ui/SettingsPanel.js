import { CONFIG } from '../data/config.js';
import { MENU_TEXT } from '../data/menuText.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { Comfort } from '../systems/Comfort.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';
import { ComfortControl } from './ComfortControl.js';
import { MusicControl } from './MusicControl.js';
import { ThemePanel } from './ThemePanel.js';
import { UiSounds } from './UiSounds.js';
import { VolumeControl } from './VolumeControl.js';

export class SettingsPanel {
  constructor(audio, tutorialProgress) {
    this.audio = audio;
    this.progress = tutorialProgress;
    this.active = false;
    const { width, height, volumeY, musicY, comfortY, simple, done } = this.settings;
    const centerX = CONFIG.canvas.width / 2;
    this.x = centerX - width / 2;
    this.y = (CONFIG.canvas.height - height) / 2;
    this.volumeControl = new VolumeControl(centerX + CONFIG.menus.pause.volume.right, this.y + volumeY);
    this.musicControl = new MusicControl(centerX + CONFIG.menus.pause.volume.right, this.y + musicY);
    this.comfortControl = new ComfortControl(centerX, this.y + comfortY);
    this.simpleButton = new Button({ x: centerX - simple.width / 2, y: this.y + simple.y, width: simple.width, height: simple.height, label: '', fontSize: simple.fontSize, quiet: true, sound: 'uiToggle' });
    this.doneButton = new Button({ x: centerX - done.width / 2, y: this.y + height - done.bottom - done.height, width: done.width, height: done.height, label: '', fontSize: 20, sound: null });
  }

  get settings() {
    return CONFIG.menus.settings;
  }

  open() {
    this.active = true;
  }

  isHovering(mouse) {
    return this.simpleButton.isHovered(mouse) || this.doneButton.isHovered(mouse) || this.volumeControl.contains(mouse) || this.musicControl.contains(mouse) || this.comfortControl.contains(mouse);
  }

  update(input) {
    const volumeChanged = this.volumeControl.handleInput(input, this.audio);
    const musicChanged = this.musicControl.handleInput(input, this.audio);
    const comfortChanged = this.comfortControl.handleInput(input);
    if (volumeChanged || musicChanged || comfortChanged) SaveSystem.saveSettings({ ...this.audio.settings, ...Comfort.settings });
    if (this.simpleButton.isClicked(input)) this.progress.setSimpleMode(!this.progress.simpleMode);
    if (!this.doneButton.isClicked(input) && !input.wasPressed('Escape')) return;
    UiSounds.emit('uiClose');
    this.active = false;
  }

  render(ctx, mouse) {
    if (!this.active) return;
    const { theme } = CONFIG;
    const { width, height, title } = this.settings;
    const { simpleMode } = this.progress;
    const centerX = CONFIG.canvas.width / 2;
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ThemePanel.board(ctx, this.x, this.y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${title.size}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(MENU_TEXT.settings, simpleMode), centerX, this.y + title.y);
    this.volumeControl.renderLabelled(ctx, this.audio, TutorialText.pick(MENU_TEXT.volume, simpleMode));
    this.musicControl.renderLabelled(ctx, this.audio, TutorialText.pick(MENU_TEXT.music, simpleMode));
    this.comfortControl.render(ctx, mouse);
    this.simpleButton.label = `${TutorialText.pick(TUTORIAL_UI.simpleMode, simpleMode)}: ${simpleMode ? 'On' : 'Off'}`;
    this.simpleButton.render(ctx, mouse);
    this.doneButton.label = TutorialText.pick(MENU_TEXT.done, simpleMode);
    this.doneButton.render(ctx, mouse);
    ctx.restore();
  }
}
