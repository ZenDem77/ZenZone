import { BandageDrift } from '../../effects/reaper/BandageDrift.js';
import { BloodSign } from '../../scroll/BloodSign.js';
import { ComboScript } from '../../scroll/ComboScript.js';
import { ComboTotals } from '../../scroll/ComboTotals.js';
import { ReaperNotes } from '../../scroll/ReaperNotes.js';
import { ReaperWatcher } from '../../scroll/ReaperWatcher.js';
import { SCYTHE_HOOK } from './combat.js';
import { REAPER_COMBOS } from './comboList.js';
import { REAPER_GLYPHS } from './glyphs.js';
import { BANDAGE, BANDAGE_COLORS } from './scroll.js';
import { REAPER_CHAPTERS, REAPER_FLOW, REAPER_NOTES_TEXT, REAPER_TIMING_TEXT } from './scrollChapters.js';
import { REAPER_SCENES } from './scrollScenes.js';

export const REAPER_BOOK = {
  chapters: REAPER_CHAPTERS,
  combos: REAPER_COMBOS,
  comboKit: { script: ComboScript, totals: ComboTotals, look: { drop: BloodSign.drop }, glyphs: { skill: REAPER_GLYPHS.wound, attack: REAPER_GLYPHS.attack } },
  flow: REAPER_FLOW,
  text: REAPER_NOTES_TEXT,
  scenes: REAPER_SCENES,
  colors: BANDAGE_COLORS,
  light: BANDAGE.light,
  foe: BANDAGE.foe,
  button: BANDAGE.button,
  bar: { ...BANDAGE.bar, perfect: SCYTHE_HOOK.perfect, text: REAPER_TIMING_TEXT },
  sign: BloodSign,
  notes: ReaperNotes,
  watcher: ReaperWatcher,
  drift: BandageDrift,
  wraps: BANDAGE.wraps,
};
