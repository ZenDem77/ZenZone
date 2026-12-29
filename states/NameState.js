import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { NAME_TEXT } from '../data/menuText.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { Backdrop } from '../ui/Backdrop.js';
import { NamePrompt } from '../ui/NamePrompt.js';
import { UiSounds } from '../ui/UiSounds.js';

export class NameState extends State {
  constructor(game) {
    super(game);
    this.prompt = new NamePrompt();
    this.classId = null;
    this.slot = null;
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  get textEntry() {
    return this.prompt.active ? this.prompt.entry : null;
  }

  enter({ classId, slot }) {
    this.classId = classId;
    this.slot = slot;
    Backdrop.scene.setHero(getClass(classId), []);
    this.prompt.open({ title: NAME_TEXT.newTitle, confirm: NAME_TEXT.begin, value: '' });
    this.prompt.suggest();
  }

  update() {
    const { input } = this.game;
    this.game.setPointer(this.prompt.isHovering(input.mouse));
    const action = this.prompt.update(this.game.step, input);
    if (action === 'cancel') {
      if (input.wasPressed('Escape')) UiSounds.emit('uiBack');
      this.game.changeState('SlotSelect', { mode: 'new', classId: this.classId, slot: this.slot });
    }
    if (action === 'confirm') this.begin(this.prompt.entry.name);
  }

  begin(name) {
    const { classId, slot, game } = this;
    game.enterWorld(() => {
      if (SaveSystem.deleteSlot(slot, game.now())) game.startRun(classId, slot, name);
      else game.changeState('SlotSelect', { mode: 'new', classId, slot });
    });
  }

  render(ctx) {
    this.prompt.render(ctx, this.game.input.mouse, this.game.tutorialProgress.simpleMode);
  }
}
