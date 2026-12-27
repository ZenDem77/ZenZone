import { PageDrift } from '../../effects/katana/PageDrift.js';
import { KatanaNotes } from '../../scroll/KatanaNotes.js';
import { MoonSign } from '../../scroll/MoonSign.js';
import { ScrollWatcher } from '../../scroll/ScrollWatcher.js';
import { KATANA_PARRY } from './combat.js';
import { SCROLL_COLORS } from './scroll.js';
import { SCROLL_CHAPTERS, SCROLL_FLOW, SCROLL_TEXT } from './scrollChapters.js';
import { SCROLL_PAGE, TIMING_BAR, TIMING_TEXT } from './scrollPage.js';
import { SCROLL_SCENES, STAGE, STAGE_FOE } from './scrollScenes.js';

export const KATANA_BOOK = {
  chapters: SCROLL_CHAPTERS,
  flow: SCROLL_FLOW,
  text: SCROLL_TEXT,
  scenes: SCROLL_SCENES,
  colors: SCROLL_COLORS,
  light: STAGE.light,
  foe: STAGE_FOE,
  button: SCROLL_PAGE.button,
  bar: { track: TIMING_BAR.track, line: TIMING_BAR.line, zones: TIMING_BAR.zones, perfect: KATANA_PARRY.perfect, text: TIMING_TEXT },
  sign: MoonSign,
  notes: KatanaNotes,
  watcher: ScrollWatcher,
  drift: PageDrift,
  wraps: null,
};
