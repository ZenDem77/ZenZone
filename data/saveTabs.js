import { JourneyTab } from '../ui/saves/JourneyTab.js';
import { SaveCompanionTab } from '../ui/saves/SaveCompanionTab.js';
import { SaveInventoryTab } from '../ui/saves/SaveInventoryTab.js';
import { SaveMemoriesTab } from '../ui/saves/SaveMemoriesTab.js';
import { SaveStatsTab } from '../ui/saves/SaveStatsTab.js';
import { SaveTitlesTab } from '../ui/saves/SaveTitlesTab.js';
import { CHARACTER_TABS, JOURNAL_TABS } from './characterTabs.js';

const fromBook = (id, tab) => {
  const page = [...CHARACTER_TABS, ...JOURNAL_TABS].find((entry) => entry.id === id);
  return { ...page, tab: tab ?? page.tab };
};

export const SAVE_TABS = [
  {
    id: 'journey',
    label: 'Journey',
    tab: JourneyTab,
    icon: [
      { type: 'circle', cx: 0, cy: 0, r: 0.85 },
      { type: 'fill', points: [[0, -0.6], [0.2, 0], [0, 0.6], [-0.2, 0]] },
    ],
  },
  fromBook('stats', SaveStatsTab),
  fromBook('skills'),
  fromBook('titles', SaveTitlesTab),
  fromBook('companion', SaveCompanionTab),
  fromBook('memories', SaveMemoriesTab),
  fromBook('inventory', SaveInventoryTab),
];
