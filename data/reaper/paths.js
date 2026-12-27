import { Hysterics } from '../../entities/passives/Hysterics.js';
import { Bloodletting } from '../../entities/skills/Bloodletting.js';
import { REAPER_FINAL } from './final.js';
import { REAPER_GLYPHS } from './glyphs.js';
import { FIRST_SENSES, SECOND_SENSES } from './senses.js';

const SKILL = {
  type: Bloodletting,
  name: 'Bloodletting',
  kind: 'Offense',
  glyph: REAPER_GLYPHS.wound,
  text: {
    standard: 'Costs HP. Two clicks, then E twice: a wound, +{bonusPct}% damage from you for {lasts}s. Three clicks, then E three times: heavy cuts.',
    simple: 'Costs HP. Click twice, then E twice to wound. Click three times, then E three times to hit hard.',
    touch: {
      standard: 'Costs HP. Two taps, then skill twice: a wound, +{bonusPct}% damage from you for {lasts}s. Three taps, then skill three times: heavy cuts.',
      simple: 'Costs HP. Tap twice, then skill twice to wound. Tap three times, then skill three times to hit hard.',
    },
  },
  cooldown: 0,
  bonus: 0.2,
  lasts: 12,
  lastCut: 0.95,
};

export const REAPER_PATHS = [
  {
    id: 'laughing',
    finals: [REAPER_FINAL],
    minors: [
      { level: 30, after: 1, target: 'passive', name: 'Louder', text: { standard: 'Hysterics +{shareFromPct}% → +{sharePct}% each', simple: 'Hysterics makes you faster' }, changes: { share: 0.05 } },
      { level: 40, after: 1, target: 'heavy', name: 'Deeper', text: { standard: 'Full Drink {hitsFrom} → {hits} hits', simple: 'Your biggest heavy attack hits more often' }, changes: { hits: 11, maxMultiplier: 3.85 } },
      { level: 60, after: 2, target: 'skill', name: 'It Won’t Close', text: { standard: 'Wounds last {lastsFrom}s → {lasts}s', simple: 'Wounds last longer' }, changes: { lasts: 16 } },
      { level: 70, after: 2, target: 'skill', name: 'Seconds', text: { standard: 'The last heavy cut x{lastCutFrom} → x{lastCut}', simple: 'The last heavy cut hits harder' }, changes: { lastCut: 1.2 } },
    ],
    name: 'Laughing Reaper',
    focus: {
      role: { standard: 'Scythe', simple: 'Scythe' },
      text: { standard: 'One path, with no other to switch to.', simple: 'There is only one path. You cannot switch.' },
    },
    glyph: REAPER_GLYPHS.laughing,
    passive: {
      type: Hysterics,
      name: 'Hysterics',
      text: {
        standard: 'Each finished combo makes you attack {sharePct}% faster, up to {most} times. Dropping a combo ends it.',
        simple: 'Finish combos to attack faster. Dropping one ends it.',
      },
      share: 0.04,
      most: 3,
      lasts: 12,
    },
    skill: SKILL,
    senses: FIRST_SENSES,
    next: {
      id: 'psycho',
      name: 'Crimson Psycho',
      glyph: REAPER_GLYPHS.psycho,
      skill: SKILL,
      heavy: { burst: 0.9, encore: 3 },
      senses: SECOND_SENSES,
    },
  },
];
