import { SCROLL_CHAPTERS } from './katana/scrollChapters.js';
import { REAPER_COMBOS } from './reaper/comboList.js';
import { REAPER_CHAPTERS } from './reaper/scrollChapters.js';

const CHAPTERS = { katana: SCROLL_CHAPTERS, scythe: REAPER_CHAPTERS };

export const chaptersOf = (classId) => CHAPTERS[classId] ?? SCROLL_CHAPTERS;
export const chapterOf = (id) => [...Object.values(CHAPTERS).flat(), REAPER_COMBOS].find((chapter) => chapter.id === id);
