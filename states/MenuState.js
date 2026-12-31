import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { CLASSES, getClass } from '../data/classes.js';
import { MENU_TEXT } from '../data/menuText.js';
import { PATCH_NOTES_TEXT, PATCH_NOTES_VIEW } from '../data/patchNotesView.js';
import { PatchNews } from '../systems/PatchNews.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { FRIENDS } from '../data/song.js';
import { Song } from '../systems/Song.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Backdrop } from '../ui/Backdrop.js';
import { Button } from '../ui/Button.js';
import { NewsDot } from '../ui/NewsDot.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';
import { SaveLabel } from '../ui/saves/SaveLabel.js';
import { SettingsPanel } from '../ui/settings/SettingsPanel.js';
import { ThemePanel } from '../ui/ThemePanel.js';

export class MenuState extends State {
  constructor(game) {
    super(game);
    this.settingsPanel = new SettingsPanel(game);
    this.latest = null;
    this.entries = [];
    this.age = 0;
    const { width, height, fontSize } = PATCH_NOTES_VIEW.button;
    this.notesButton = new Button({ x: 0, y: 0, width, height, label: '', fontSize, quiet: true, sound: 'uiOpen' });
    this.freshNotes = false;
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  get score() {
    return this.latest?.data.story?.ended ? Song.score('finished', [...FRIENDS, 'zen']) : null;
  }

  enter() {
    this.latest = SaveSystem.latestSlot();
    this.age = 0;
    this.settingsPanel.active = false;
    const { data } = this.latest ?? {};
    Backdrop.scene.setHero(data ? getClass(data.classId) : CLASSES[0], data?.classPath ?? [], data);
    this.entries = this.buildEntries();
    this.freshNotes = PatchNews.fresh;
    Object.assign(this.notesButton, { x: MenuLayout.right - this.notesButton.width, y: PATCH_NOTES_VIEW.button.y });
  }

  buildEntries() {
    const { left, button } = CONFIG.menus.main;
    const { latest, game } = this;
    const list = [
      latest && { text: 'resume', tall: true, sound: 'uiConfirm', action: () => game.enterWorld(() => game.continueRun(latest.slot)) },
      { text: 'newGame', quiet: Boolean(latest), sound: 'uiConfirm', action: () => game.changeState('ClassSelect') },
      (latest || SaveSystem.deletedSaves().length > 0) && { text: 'saves', quiet: true, sound: 'uiOpen', action: () => game.changeState('SlotSelect', { mode: 'load' }) },
      { text: 'tutorial', quiet: true, sound: 'uiOpen', action: () => game.startTutorial() },
      { text: 'settings', quiet: true, sound: 'uiOpen', action: () => this.settingsPanel.open() },
    ].filter(Boolean);
    let { y } = button;
    return list.map(({ text, tall = false, quiet = false, sound, action }) => {
      const height = tall ? button.tall : button.height;
      const entry = { text, tall, action, button: new Button({ x: left, y, width: button.width, height, label: '', fontSize: button.fontSize, quiet, sound }) };
      y += height + button.gap;
      return entry;
    });
  }

  entry(text) {
    return this.entries.find((item) => item.text === text) ?? null;
  }

  update() {
    const { input } = this.game;
    if (this.settingsPanel.active) {
      this.settingsPanel.update(input);
      this.game.setPointer(this.settingsPanel.active && this.settingsPanel.isHovering(input.mouse));
      return;
    }
    this.game.setPointer([this.notesButton, ...this.entries.map(({ button }) => button)].some((button) => button.isHovered(input.mouse)));
    if (this.notesButton.isClicked(input)) {
      this.game.changeState('PatchNotes');
      return;
    }
    this.entries.find(({ button }) => button.isClicked(input))?.action();
  }

  updateRealtime(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const simple = this.game.tutorialProgress.simpleMode;
    const mouse = this.settingsPanel.active ? { x: -1, y: -1 } : this.game.input.mouse;
    this.renderTitle(ctx, simple);
    this.renderNotesButton(ctx, simple, mouse);
    const { stagger, duration, slide } = CONFIG.menus.main.reveal;
    this.entries.forEach(({ text, tall, button }, index) => {
      const shown = Math.max(0, Math.min(1, (this.age - index * stagger) / duration));
      button.label = TutorialText.pick(MENU_TEXT[text], simple);
      button.detail = tall ? `${SaveLabel.name(this.latest.slot, this.latest.data.name, simple)} · Lv ${this.latest.data.level}` : '';
      ctx.save();
      ctx.globalAlpha = shown;
      ctx.translate(-slide * (1 - shown) ** 3, 0);
      button.render(ctx, mouse);
      ctx.restore();
    });
    this.settingsPanel.render(ctx, this.game.input.mouse);
  }

  renderNotesButton(ctx, simple, mouse) {
    const { notesButton: button } = this;
    const { radius, inset } = PATCH_NOTES_VIEW.button.dot;
    button.label = TutorialText.pick(PATCH_NOTES_TEXT.title, simple);
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.age / CONFIG.menus.main.reveal.duration);
    button.render(ctx, mouse);
    if (this.freshNotes) NewsDot.render(ctx, button.x + inset, button.y + inset, radius);
    ctx.restore();
  }

  renderTitle(ctx, simple) {
    const { left, title, subtitle, divider } = CONFIG.menus.main;
    const { theme } = CONFIG;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `bold ${title.size}px ${theme.font}`;
    ctx.strokeStyle = title.outline;
    ctx.lineWidth = title.outlineWidth;
    ctx.shadowColor = title.bottom;
    ctx.shadowBlur = title.glow;
    ctx.strokeText('ZenZone', left, title.y);
    ctx.shadowBlur = 0;
    const gold = ctx.createLinearGradient(0, title.y - title.size / 2, 0, title.y + title.size / 2);
    gold.addColorStop(0, title.top);
    gold.addColorStop(1, title.bottom);
    ctx.fillStyle = gold;
    ctx.fillText('ZenZone', left, title.y);
    ctx.font = `italic ${subtitle.size}px ${theme.font}`;
    ctx.lineWidth = title.outlineWidth / 2;
    ctx.strokeText(TutorialText.pick(MENU_TEXT.tagline, simple), left, subtitle.y);
    ctx.fillStyle = subtitle.color;
    ctx.fillText(TutorialText.pick(MENU_TEXT.tagline, simple), left, subtitle.y);
    ctx.restore();
    ThemePanel.divider(ctx, left + divider.width / 2, divider.y, divider.width, title.bottom);
  }
}
