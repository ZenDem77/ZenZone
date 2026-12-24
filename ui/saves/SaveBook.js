import { SAVE_TABS } from '../../data/saveTabs.js';
import { CharacterScreen } from '../character/CharacterScreen.js';

export class SaveBook extends CharacterScreen {
  constructor() {
    super(SAVE_TABS);
  }

  startingIndex() {
    return 0;
  }

  selectTab(index) {
    this.activeIndex = index;
  }
}
