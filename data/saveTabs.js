import { JourneyTab } from '../ui/saves/JourneyTab.js';
import { CHARACTER_TABS, JOURNAL_TABS } from './characterTabs.js';

const fromBook = (id) => [...CHARACTER_TABS, ...JOURNAL_TABS].find((tab) => tab.id === id);

export const SAVE_TABS = [
  {
    id: 'journey',
    label: 'Journey',
    ribbonColor: '#5233a8',
    tab: JourneyTab,
    icon: [
      { type: 'circle', cx: 0, cy: 0, r: 0.85 },
      { type: 'fill', points: [[0, -0.6], [0.2, 0], [0, 0.6], [-0.2, 0]] },
    ],
  },
  fromBook('stats'),
  fromBook('skills'),
  fromBook('titles'),
  fromBook('companion'),
  fromBook('memories'),
  fromBook('inventory'),
];
