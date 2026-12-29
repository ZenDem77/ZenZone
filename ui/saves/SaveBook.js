import { SAVE_TABS } from '../../data/saveTabs.js';
import { BookScreen } from '../character/BookScreen.js';

export class SaveBook extends BookScreen {
  constructor() {
    super(SAVE_TABS);
  }
}
