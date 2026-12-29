import { JOURNAL_TABS } from '../../data/characterTabs.js';
import { CONFIG } from '../../data/config.js';
import { PHONE_JOURNAL } from '../../data/phoneSizes.js';
import { JournalNews } from '../../systems/JournalNews.js';
import { BookScreen } from './BookScreen.js';

export class Journal extends BookScreen {
  static lastId = null;

  constructor() {
    super(JOURNAL_TABS, { columns: 1, hero: false, look: PHONE_JOURNAL });
  }

  get key() {
    return CONFIG.journal.key;
  }

  hasNews(tab, { player, state }) {
    return JournalNews.has(tab.definition.id, state.game.run, player);
  }

  startingIndex(context) {
    const fresh = this.tabs.findIndex((tab) => this.hasNews(tab, context));
    return fresh !== -1 ? fresh : Math.max(0, this.indexOf(Journal.lastId));
  }

  selectTab(index) {
    super.selectTab(index);
    Journal.lastId = this.activeTab.definition.id;
  }

  update(realDt, input, context) {
    super.update(realDt, input, context);
    if (this.active && !this.turn) JournalNews.read(this.activeTab.definition.id, context.state.game.run, context.player);
  }
}
