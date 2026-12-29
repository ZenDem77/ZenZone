import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { StatsTab } from '../character/StatsTab.js';

export class SaveStatsTab extends StatsTab {
  get tile() {
    return { ...super.tile, ...SAVE_BOOK_VIEW.stats };
  }
}
