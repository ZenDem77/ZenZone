import { SCROLL_CHAPTERS } from './katana/scrollChapters.js';
import { REAPER_COMBOS } from './reaper/comboList.js';
import { REAPER_CHAPTERS } from './reaper/scrollChapters.js';
import { DAGGER_COMBOS } from './dagger/comboList.js';
import { DAGGER_CHAPTERS } from './dagger/scrollChapters.js';

const CHAPTERS = { katana: SCROLL_CHAPTERS, scythe: REAPER_CHAPTERS, dagger: DAGGER_CHAPTERS };

export const chaptersOf = (classId) => CHAPTERS[classId] ?? SCROLL_CHAPTERS;
export const chapterOf = (id) => [...Object.values(CHAPTERS).flat(), REAPER_COMBOS, DAGGER_COMBOS].find((chapter) => chapter.id === id);
