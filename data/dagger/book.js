import { LinkDrift } from '../../effects/dagger/LinkDrift.js';
import { LinkNotes } from '../../scroll/LinkNotes.js';
import { LinkScript } from '../../scroll/LinkScript.js';
import { LinkSign } from '../../scroll/LinkSign.js';
import { LinkTotals } from '../../scroll/LinkTotals.js';
import { LinkWatcher } from '../../scroll/LinkWatcher.js';
import { DAGGER_GUARD } from './combat.js';
import { DAGGER_COMBOS } from './comboList.js';
import { DAGGER_GLYPHS } from './glyphs.js';
import { LINK_COLORS, LINK_PAGE } from './scroll.js';
import { DAGGER_CHAPTERS, DAGGER_FLOW, DAGGER_NOTES_TEXT, DAGGER_TIMING_TEXT } from './scrollChapters.js';
import { DAGGER_SCENES } from './scrollScenes.js';

export const DAGGER_BOOK = {
  chapters: DAGGER_CHAPTERS,
  combos: DAGGER_COMBOS,
  comboKit: {
    script: LinkScript,
    totals: LinkTotals,
    look: { ink: '#0b1124', fill: '#edf3fb', blood: '#2c5fc0' },
    glyphs: { skill: DAGGER_GLYPHS.shackle, attack: DAGGER_GLYPHS.attack, guard: DAGGER_GLYPHS.defend },
  },
  flow: DAGGER_FLOW,
  text: DAGGER_NOTES_TEXT,
  scenes: DAGGER_SCENES,
  colors: LINK_COLORS,
  light: LINK_PAGE.light,
  foe: LINK_PAGE.foe,
  button: LINK_PAGE.button,
  bar: { ...LINK_PAGE.bar, perfect: DAGGER_GUARD.perfect, text: DAGGER_TIMING_TEXT },
  sign: LinkSign,
  notes: LinkNotes,
  watcher: LinkWatcher,
  drift: LinkDrift,
  wraps: null,
  layered: true,
};
