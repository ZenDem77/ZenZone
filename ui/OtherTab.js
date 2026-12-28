import { CONFIG } from '../data/config.js';
import { OTHER_TAB_TEXT } from '../data/menuText.js';
import { ChoiceWindow } from './ChoiceWindow.js';

export class OtherTab extends ChoiceWindow {
  constructor() {
    super(CONFIG.menus.otherTab, OTHER_TAB_TEXT, ['play', 'menu']);
  }

  get playButton() {
    return this.firstButton;
  }

  get menuButton() {
    return this.secondButton;
  }
}
