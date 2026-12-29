import { PartsTab } from './PartsTab.js';
import { QuestList } from './QuestList.js';
import { StoryChapters } from './StoryChapters.js';
import { TrustPlaces } from './TrustPlaces.js';

export class QuestsTab extends PartsTab {
  constructor(definition) {
    super(definition, [QuestList, StoryChapters, TrustPlaces]);
  }
}
