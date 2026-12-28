import { CONFIG } from '../data/config.js';
import { UPDATE_TEXT } from '../data/menuText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { ChoiceWindow } from './ChoiceWindow.js';
import { NoticeBanner } from './NoticeBanner.js';

export class UpdateNotice extends ChoiceWindow {
  constructor() {
    super(CONFIG.menus.updateNotice, UPDATE_TEXT.loading, []);
    this.banner = new NoticeBanner(CONFIG.menus.updateNotice.banner);
    this.onUpdate = null;
  }

  show(phase, choices = []) {
    this.text = UPDATE_TEXT[phase];
    this.choices = choices;
    this.banner.clear();
    this.open();
  }

  offer(onUpdate) {
    this.onUpdate = onUpdate;
    this.show('ready', ['now']);
  }

  tell(simple) {
    this.banner.show(TutorialText.pick(UPDATE_TEXT.playing, simple));
  }

  answer() {
    this.show('installing');
    this.onUpdate();
  }
}
