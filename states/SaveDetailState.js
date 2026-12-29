import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { MENU_TEXT, NAME_TEXT, SAVE_TEXT } from '../data/menuText.js';
import { ENDING_TEXT } from '../data/ending.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Backdrop } from '../ui/Backdrop.js';
import { Button } from '../ui/Button.js';
import { NamePrompt } from '../ui/NamePrompt.js';
import { DeletePrompt } from '../ui/saves/DeletePrompt.js';
import { SaveBook } from '../ui/saves/SaveBook.js';
import { SaveLabel } from '../ui/saves/SaveLabel.js';
import { SavePreview } from '../ui/saves/SavePreview.js';
import { UiSounds } from '../ui/UiSounds.js';

export class SaveDetailState extends State {
  constructor(game) {
    super(game);
    this.book = new SaveBook();
    this.prompt = new NamePrompt();
    this.deletePrompt = new DeletePrompt();
    this.preview = null;
    this.copiedTo = null;
    this.copiedAge = 0;
    const { buttons } = CONFIG.menus.saveBook;
    const make = (width, options) => new Button({ x: 0, y: buttons.y, width, height: buttons.height, label: '', fontSize: buttons.fontSize, ...options });
    this.backButton = make(buttons.back, { quiet: true, sound: null });
    this.renameButton = make(buttons.small, { quiet: true, sound: 'uiOpen' });
    this.copyButton = make(buttons.copy, { quiet: true, sound: null });
    this.deleteButton = make(buttons.small, { quiet: true, sound: null });
    this.enterButton = make(buttons.enter, { sound: 'uiConfirm' });
    let x = buttons.left;
    [this.backButton, this.renameButton, this.copyButton, this.deleteButton].forEach((button) => {
      button.x = x;
      x += button.width + buttons.gap;
    });
    this.watchButton = make(buttons.watch, { quiet: true, sound: 'uiConfirm' });
    this.watchButton.x = x;
    this.enterButton.x = CONFIG.canvas.width - CONFIG.characterScreen.book.shift * 2 - buttons.left - buttons.enter;
  }

  get backdrop() {
    return 'page';
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  get textEntry() {
    return this.prompt.active ? this.prompt.entry : null;
  }

  get buttons() {
    const watch = this.preview?.run.story.ended ? [this.watchButton] : [];
    if (this.book.phone) return [this.enterButton, this.renameButton, this.deleteButton, this.copyButton, ...watch];
    return [this.backButton, this.renameButton, this.copyButton, this.deleteButton, ...watch, this.enterButton];
  }

  get simple() {
    return this.game.tutorialProgress.simpleMode;
  }

  get context() {
    return this.preview.context(this.game.input.mouse);
  }

  enter({ slot }) {
    this.slot = slot;
    this.copiedTo = null;
    this.prompt.close();
    this.deletePrompt.close();
    if (!this.load()) return;
    const { data } = this.preview;
    Backdrop.scene.setHero(getClass(data.classId), data.classPath, data);
    this.book.phase = 'closed';
    this.book.open(this.context);
    if (this.book.phone) this.placeOnPhone();
  }

  placeOnPhone() {
    const { buttons } = this;
    const rows = [1, 2, 1, 1].slice(0, buttons.length - 1);
    this.book.phone.actionRects(rows).forEach((rect, index) => Object.assign(buttons[index], rect));
  }

  load() {
    const data = SaveSystem.load(this.slot);
    if (!data) {
      this.leave();
      return false;
    }
    this.preview = new SavePreview(this.slot, data, this.game.tutorialProgress, this.game.now());
    this.copyButton.enabled = SaveSystem.emptySlot() !== null;
    return true;
  }

  get saveName() {
    return SaveLabel.name(this.slot, this.preview.run.name, this.simple);
  }

  update() {
    const { input } = this.game;
    if (this.prompt.active) {
      this.updatePrompt(input);
      return;
    }
    if (this.deletePrompt.active) {
      this.updateDelete(input);
      return;
    }
    if (this.book.phase === 'closing') return;
    const clicked = this.buttons.find((button) => button.isClicked(input));
    this.game.setPointer(this.buttons.some((button) => button.isHovered(input.mouse)) || this.book.isHovering(input.mouse));
    if (clicked === this.backButton) this.book.close();
    if (clicked === this.renameButton) this.prompt.open({ title: NAME_TEXT.renameTitle, confirm: NAME_TEXT.keep, value: this.saveName });
    if (clicked === this.copyButton) this.copy();
    if (clicked === this.deleteButton) this.deletePrompt.open({ slot: this.slot, data: this.preview.data });
    if (clicked === this.enterButton) this.game.enterWorld(() => this.game.continueRun(this.slot));
    if (clicked === this.watchButton) this.game.changeState('Ending', { slot: this.slot, run: this.preview.run });
    if (!clicked) this.book.update(this.game.step, input, this.context);
    const memory = this.book.activeTab.takeRequest?.();
    if (memory) this.game.openMemory(memory, { run: this.preview.run });
  }

  updatePrompt(input) {
    this.game.setPointer(this.prompt.isHovering(input.mouse));
    const action = this.prompt.update(this.game.step, input);
    if (!action) return;
    this.prompt.close();
    if (action === 'cancel') {
      if (input.wasPressed('Escape')) UiSounds.emit('uiBack');
      return;
    }
    UiSounds.result(SaveSystem.rename(this.slot, this.prompt.entry.name), 'quillSign');
    this.load();
  }

  copy() {
    const name = TutorialText.pick(SAVE_TEXT.copyName, this.simple, { name: this.saveName });
    this.copiedTo = SaveSystem.copy(this.slot, name);
    this.copiedAge = 0;
    UiSounds.result(this.copiedTo !== null, 'uiSuccess');
    this.copyButton.enabled = SaveSystem.emptySlot() !== null;
  }

  updateDelete(input) {
    this.game.setPointer(this.deletePrompt.isHovering(input.mouse));
    const action = this.deletePrompt.update(this.game.step, input);
    if (!action) return;
    this.deletePrompt.close();
    if (action === 'delete' && UiSounds.result(SaveSystem.deleteSlot(this.slot, this.game.now()), 'uiDelete')) this.leave();
  }

  leave() {
    if (SaveSystem.latestSlot() || SaveSystem.deletedSaves().length > 0) this.game.changeState('SlotSelect', { mode: 'load' });
    else this.game.changeState('Menu');
  }

  updateRealtime(realDt) {
    this.copiedAge += realDt;
    if (this.copiedAge > CONFIG.menus.saveBook.copiedFor) this.copiedTo = null;
    if (this.book.phase === 'closing') this.book.update(realDt, this.game.input, this.context);
    if (this.book.phase === 'closed') this.leave();
  }

  copyLabel() {
    if (this.copiedTo) return TutorialText.pick(SAVE_TEXT.copied, this.simple, { slot: this.copiedTo });
    return TutorialText.pick(this.copyButton.enabled ? SAVE_TEXT.copy : SAVE_TEXT.noRoom, this.simple);
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const pick = (entry) => TutorialText.pick(entry, this.simple);
    const pointer = this.prompt.active || this.deletePrompt.active ? { x: -1, y: -1 } : mouse;
    this.book.render(ctx, this.context);
    this.backButton.label = pick(MENU_TEXT.back);
    this.renameButton.label = pick(SAVE_TEXT.rename);
    this.copyButton.label = this.copyLabel();
    this.deleteButton.label = pick(SAVE_TEXT.remove);
    this.enterButton.label = pick(SAVE_TEXT.enter);
    this.watchButton.label = pick(ENDING_TEXT.watch);
    ctx.save();
    ctx.globalAlpha = this.book.progress();
    this.buttons.forEach((button) => button.render(ctx, pointer));
    ctx.restore();
    this.prompt.render(ctx, mouse, this.simple);
    this.deletePrompt.render(ctx, mouse, this.simple);
  }
}
