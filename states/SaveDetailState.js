import { State } from './State.js';
import { CHARACTER_VIEW } from '../data/characterScreen.js';
import { CHARACTER_TEXT } from '../data/characterText.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { MENU_LAYOUT, SAVE_BOOK_VIEW } from '../data/menuScreens.js';
import { NAME_TEXT, SAVE_TEXT } from '../data/menuText.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Backdrop } from '../ui/Backdrop.js';
import { Button } from '../ui/Button.js';
import { NamePrompt } from '../ui/NamePrompt.js';
import { ScreenTitle } from '../ui/ScreenTitle.js';
import { CloseButton } from '../ui/character/CloseButton.js';
import { DangerButton } from '../ui/menu/DangerButton.js';
import { Entrance } from '../ui/menu/Entrance.js';
import { MenuKeys } from '../ui/menu/MenuKeys.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';
import { DeletePrompt } from '../ui/saves/DeletePrompt.js';
import { SaveBook } from '../ui/saves/SaveBook.js';
import { SaveFigure } from '../ui/saves/SaveFigure.js';
import { SaveLabel } from '../ui/saves/SaveLabel.js';
import { SavePreview } from '../ui/saves/SavePreview.js';
import { UiSounds } from '../ui/UiSounds.js';
import { Run } from '../world/Run.js';

export class SaveDetailState extends State {
  constructor(game) {
    super(game);
    const { fontSize } = SAVE_BOOK_VIEW.buttons;
    const box = { ...MenuLayout.action, label: '' };
    this.book = new SaveBook();
    this.figure = new SaveFigure();
    this.prompt = new NamePrompt();
    this.deletePrompt = new DeletePrompt();
    this.opening = new Entrance();
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.enterButton = new Button({ ...box, fontSize: MENU_LAYOUT.action.fontSize, sound: 'uiConfirm' });
    this.renameButton = new Button({ ...box, fontSize, quiet: true, sound: 'uiOpen' });
    this.copyButton = new Button({ ...box, fontSize, quiet: true, sound: null });
    this.deleteButton = new DangerButton({ ...box, fontSize, sound: null });
    this.preview = null;
    this.note = null;
    this.noteAge = 0;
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
    return this.book.wide ? [this.closeButton] : [this.closeButton, this.enterButton, this.renameButton, this.copyButton, this.deleteButton];
  }

  get simple() {
    return this.game.tutorialProgress.simpleMode;
  }

  get context() {
    return this.preview.context(this.pointer);
  }

  get pointer() {
    return this.prompt.active || this.deletePrompt.active ? { x: -1, y: -1 } : this.game.input.mouse;
  }

  get saveName() {
    return SaveLabel.name(this.slot, this.preview.run.name, this.simple);
  }

  get place() {
    return MenuLayout.between(this.book.list.right);
  }

  enter({ slot }) {
    this.slot = slot;
    this.note = null;
    this.prompt.close();
    this.deletePrompt.close();
    if (!this.load()) return;
    const { data, player } = this.preview;
    Backdrop.scene.setHero(getClass(data.classId), data.classPath, data);
    this.placeButtons();
    this.figure.stand(this.place);
    this.figure.show(player);
    this.book.open(this.context);
    this.opening.start();
  }

  placeButtons() {
    const { gap, apart, rename, copy, remove } = SAVE_BOOK_VIEW.buttons;
    const { action, close } = MenuLayout;
    const row = [[this.renameButton, rename, gap], [this.copyButton, copy, apart], [this.deleteButton, remove, 0]];
    const width = row.reduce((sum, [, size, after]) => sum + size + after, 0);
    row.reduce((x, [button, size, after]) => {
      Object.assign(button, { ...action, x, width: size });
      return x + size + after;
    }, this.place.x - width / 2);
    Object.assign(this.enterButton, action);
    Object.assign(this.closeButton, close);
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
    if (this.closeButton.isClicked(input) || input.wasPressed('Escape')) {
      UiSounds.emit('uiBack');
      this.leave();
      return;
    }
    if (this.press(input)) return;
    this.book.turn(MenuKeys.across(input), MenuKeys.down(input));
    this.book.update(this.game.step, input, this.context);
    if (this.book.wide) this.figure.hoveredCharacter = false;
    else this.figure.update(this.game.step, input, { player: this.preview.player }, MenuLayout.columnArea(this.place));
    this.game.setPointer(this.buttons.some((button) => button.isHovered(input.mouse)) || this.book.isHovering(input.mouse) || this.figure.hoveredCharacter);
    const memory = this.book.activeTab.takeRequest?.();
    if (memory) this.game.openMemory(memory, { run: this.preview.run });
  }

  press(input) {
    if (input.wasPressed('Enter')) {
      UiSounds.emit('uiConfirm');
      this.enterWorld();
      return true;
    }
    if (this.book.wide) return false;
    if (this.enterButton.isClicked(input)) {
      this.enterWorld();
      return true;
    }
    if (this.renameButton.isClicked(input)) {
      this.prompt.open({ title: NAME_TEXT.renameTitle, confirm: NAME_TEXT.keep, value: this.saveName });
      return true;
    }
    if (this.deleteButton.isClicked(input)) {
      this.deletePrompt.open({ slot: this.slot, data: this.preview.data });
      return true;
    }
    if (this.copyButton.isClicked(input)) {
      this.copy();
      return true;
    }
    if (!input.wasPressed('Mouse0') || !this.copyButton.contains(input.mouse)) return false;
    this.say(TutorialText.pick(SAVE_TEXT.noRoom, this.simple));
    return true;
  }

  enterWorld() {
    const { slot } = this;
    this.game.enterWorld(() => this.game.continueRun(slot));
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
    const slot = SaveSystem.copy(this.slot, name);
    UiSounds.result(slot !== null, 'uiSuccess');
    this.say(TutorialText.pick(slot === null ? SAVE_TEXT.noRoom : SAVE_TEXT.copied, this.simple, { slot }));
    this.copyButton.enabled = SaveSystem.emptySlot() !== null;
  }

  say(note) {
    this.note = note;
    this.noteAge = 0;
  }

  updateDelete(input) {
    this.game.setPointer(this.deletePrompt.isHovering(input.mouse));
    const action = this.deletePrompt.update(this.game.step, input);
    if (!action) return;
    this.deletePrompt.close();
    if (action === 'delete' && UiSounds.result(SaveSystem.deleteSlot(this.slot, this.game.now()), 'uiDelete')) this.leave();
  }

  leave() {
    const slot = SaveSystem.load(this.slot) ? this.slot : null;
    if (slot || SaveSystem.latestSlot() || SaveSystem.deletedSaves().length > 0) this.game.changeState('SlotSelect', { mode: 'load', slot });
    else this.game.changeState('Menu');
  }

  updateRealtime(realDt) {
    this.opening.update(realDt);
    this.book.updateRealtime(realDt);
    this.noteAge += realDt;
    if (this.noteAge > SAVE_BOOK_VIEW.note.time) this.note = null;
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { context } = this;
    if (!this.book.wide) this.figure.render(ctx, context);
    this.opening.render(ctx, -1, () => {
      this.renderTitle(ctx, context.player);
      this.book.renderList(ctx);
    });
    this.opening.render(ctx, 1, () => this.book.renderPanel(ctx, context));
    this.renderButtons(ctx);
    this.prompt.render(ctx, mouse, this.simple);
    this.deletePrompt.render(ctx, mouse, this.simple);
  }

  renderTitle(ctx, { className, level, levelCap }) {
    const { difficulty } = this.preview.run;
    const values = { level, cap: levelCap, difficulty: Run.difficultyName(difficulty) };
    ScreenTitle.render(ctx, this.saveName, `${className} · ${TutorialText.pick(CHARACTER_TEXT.level, this.simple, values)}`, CHARACTER_VIEW.title.width, this.book.wide ? CHARACTER_VIEW.title.wideLift : 0);
  }

  renderButtons(ctx) {
    const pick = (entry) => TutorialText.pick(entry, this.simple);
    this.renameButton.label = pick(SAVE_TEXT.rename);
    this.copyButton.label = pick(SAVE_TEXT.copy);
    this.deleteButton.label = pick(SAVE_TEXT.remove);
    this.enterButton.label = pick(SAVE_TEXT.enter);
    this.buttons.forEach((button) => button.render(ctx, this.pointer));
    if (!this.note) return;
    const { x, room } = this.place;
    ScreenTitle.write(ctx, this.note, x, { ...CHARACTER_VIEW.title, ...SAVE_BOOK_VIEW.note }, { bold: true, width: room, align: 'center' });
  }
}
