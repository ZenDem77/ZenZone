import { StatsTab } from '../ui/character/StatsTab.js';
import { LevelTab } from '../ui/character/LevelTab.js';
import { SkillsTab } from '../ui/character/SkillsTab.js';
import { ClassTab } from '../ui/character/ClassTab.js';
import { QuestsTab } from '../ui/character/QuestsTab.js';
import { TitlesTab } from '../ui/character/TitlesTab.js';
import { CompanionTab } from '../ui/character/CompanionTab.js';
import { MemoriesTab } from '../ui/character/MemoriesTab.js';
import { InventoryTab } from '../ui/character/InventoryTab.js';
import { ScrollTab } from '../ui/character/ScrollTab.js';
import { LINK_TAB } from './dagger/scroll.js';
import { REAPER_TAB } from './reaper/scroll.js';

export const CHARACTER_TABS = [
  {
    id: 'stats',
    label: 'Stats',
    tab: StatsTab,
    icon: [
      { type: 'line', points: [[-0.6, 0.75], [-0.6, 0.1]] },
      { type: 'line', points: [[0, 0.75], [0, -0.35]] },
      { type: 'line', points: [[0.6, 0.75], [0.6, -0.8]] },
    ],
  },
  {
    id: 'level',
    label: 'Level',
    tab: LevelTab,
    icon: [
      { type: 'fill', points: [[0, -0.85], [0.75, 0], [0.28, 0], [0.28, 0.8], [-0.28, 0.8], [-0.28, 0], [-0.75, 0]] },
    ],
  },
  {
    id: 'skills',
    label: 'Skills',
    tab: SkillsTab,
    icon: [
      { type: 'fill', points: [[0.15, -0.95], [-0.6, 0.12], [-0.06, 0.12], [-0.22, 0.95], [0.6, -0.16], [0.06, -0.16]] },
    ],
  },
  {
    id: 'class',
    label: 'Class',
    tab: ClassTab,
    icon: [
      { type: 'line', points: [[0, 0.85], [0, 0.15], [-0.6, -0.35]] },
      { type: 'line', points: [[0, 0.15], [0.6, -0.35]] },
      { type: 'circle', cx: -0.6, cy: -0.6, r: 0.25, fill: true },
      { type: 'circle', cx: 0.6, cy: -0.6, r: 0.25, fill: true },
    ],
  },
  {
    id: 'scroll',
    label: 'Moon Scroll',
    looks: { scythe: REAPER_TAB, dagger: LINK_TAB },
    tab: ScrollTab,
    icon: [
      { type: 'fill', points: [[0.28, -0.86], [-0.24, -0.78], [-0.66, -0.42], [-0.84, 0.04], [-0.68, 0.5], [-0.28, 0.82], [0.24, 0.88], [0.66, 0.62], [0.2, 0.52], [-0.12, 0.26], [-0.24, -0.1], [-0.14, -0.48]] },
      { type: 'circle', cx: 0.5, cy: -0.16, r: 0.11, fill: true },
    ],
  },
];

export const JOURNAL_TABS = [
  {
    id: 'inventory',
    label: 'Inventory',
    tab: InventoryTab,
    icon: [
      { type: 'line', points: [[-0.72, -0.25], [0.72, -0.25], [0.6, 0.8], [-0.6, 0.8], [-0.72, -0.25]] },
      { type: 'arc', cx: 0, cy: -0.25, r: 0.36, start: Math.PI, end: Math.PI * 2 },
    ],
  },
  {
    id: 'quests',
    label: 'Quests',
    tab: QuestsTab,
    icon: [
      { type: 'line', points: [[-0.6, -0.8], [0.6, -0.8], [0.6, 0.8], [-0.6, 0.8], [-0.6, -0.8]] },
      { type: 'line', points: [[0, -0.45], [0, 0.15]] },
      { type: 'circle', cx: 0, cy: 0.45, r: 0.12, fill: true },
    ],
  },
  {
    id: 'companion',
    label: 'Companion',
    tab: CompanionTab,
    icon: [
      { type: 'line', points: [[-0.6, 0.2], [-0.6, -0.85], [-0.2, -0.45], [0.2, -0.45], [0.6, -0.85], [0.6, 0.2], [0, 0.85], [-0.6, 0.2]] },
      { type: 'circle', cx: -0.24, cy: 0.05, r: 0.11, fill: true },
      { type: 'circle', cx: 0.24, cy: 0.05, r: 0.11, fill: true },
    ],
  },
  {
    id: 'titles',
    label: 'Titles',
    tab: TitlesTab,
    icon: [
      { type: 'circle', cx: 0, cy: -0.25, r: 0.52 },
      { type: 'line', points: [[-0.35, 0.2], [-0.5, 0.9], [0, 0.6], [0.5, 0.9], [0.35, 0.2]] },
    ],
  },
  {
    id: 'memories',
    label: 'Memories',
    tab: MemoriesTab,
    icon: [
      { type: 'line', points: [[0, -0.9], [0.55, -0.1], [0.4, 0.6], [0, 0.85], [-0.4, 0.6], [-0.55, -0.1], [0, -0.9]] },
      { type: 'circle', cx: 0, cy: 0.35, r: 0.18, fill: true },
    ],
  },
];

export const PRACTICE_TABS = CHARACTER_TABS.filter(({ id }) => id !== 'scroll').map((tab) => ({ ...tab, always: true }));
