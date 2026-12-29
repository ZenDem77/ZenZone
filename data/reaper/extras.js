import { Dread } from '../../entities/passives/Dread.js';
import { NotDoneYet } from '../../entities/passives/NotDoneYet.js';
import { Scent } from '../../entities/passives/Scent.js';
import { REAPER_GLYPHS } from './glyphs.js';

export const REAPER_EXTRAS = {
  scent: {
    type: Scent,
    name: 'Scent',
    label: 'Tracking',
    text: {
      standard: 'Wounded enemies cannot heal, leave a dark trail, and stay marked at the edge of the screen.',
      simple: 'Wounded enemies cannot heal. You always see where they are.',
    },
    drip: 0.22,
    marks: { reach: 1500, inset: 34, size: 9, ink: '#140305', color: '#7d101c', opacity: 0.85 },
  },
  dread: {
    type: Dread,
    name: 'Dread',
    label: 'Fear',
    text: {
      standard: 'Enemies tremble instead of attacking until you hit them. Bosses and some quest enemies are not afraid.',
      simple: 'Enemies are afraid and do not attack until you hit them. Bosses are not afraid.',
    },
    near: 170,
    step: 0.32,
    stare: { face: 'frightened', hold: 0.4 },
    shiver: 'dreadShiver',
  },
  notDoneYet: {
    type: NotDoneYet,
    name: 'Not Done Yet',
    label: 'Last stand',
    glyph: REAPER_GLYPHS.notDoneYet,
    text: {
      standard: 'A deadly hit takes all your spilled blood instead and leaves you at {sharePct}% HP. Needs at least half blood. Once per boss fight, every {rest}s elsewhere.',
      simple: 'With enough spilled blood, a deadly hit does not kill you. It works once per boss fight.',
    },
    share: 0.1,
    rest: 90,
    guard: 1.2,
    shout: 'Not done yet!',
    color: '#efe6d8',
    sound: 'notDoneYet',
    ring: { startRadius: 20, endRadius: 190, duration: 0.45, lineWidth: 5 },
    shake: { magnitude: 13, duration: 0.35, decay: true },
    stop: 0.28,
  },
};
