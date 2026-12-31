import { AgonyDivine } from '../../entities/ultimates/AgonyDivine.js';
import { AgonyScene } from '../../cinematics/agony/AgonyScene.js';
import { AgonyPicture } from '../../cinematics/agony/AgonyPicture.js';
import { AGONY_SCORE, AGONY_SHORT_SCORE } from './agonyScore.js';
import { AGONY_SCRIPT } from './agony.js';
import { WILD } from './chains.js';
import { REAPER_GLYPHS } from './glyphs.js';

export const REAPER_FINAL = {
  id: 'death',
  name: 'Death',
  glyph: REAPER_GLYPHS.death,
  ultimate: {
    type: AgonyDivine,
    name: 'Agony Divine',
    kind: 'Self, offense',
    text: {
      standard: 'For {duration}s you take {reductionPct}% less damage, stuns are {stunCutPct}% shorter, you bleed into spilled blood, deal {damagePct}% more, and every attack reaches farther. Red hits take no combo steps, gold hits only one.',
      simple: 'For {duration}s you are hard to kill or stun, hit harder and reach farther. Red hits do not break your combo. You also bleed.',
    },
    chargeHits: 22,
    cooldown: 24,
    duration: 12,
    reduction: 0.7,
    stunCut: 0.5,
    slips: { red: 0, gold: 1 },
    damage: WILD.damage,
    bleed: 0.02,
    reach: 700,
    sound: 'agonyDivine',
    colors: { paper: '#efe6d8', ink: '#120305', core: '#fffaf0', mid: '#b8303c', deep: '#6d0a16', dark: '#050102' },
    scene: { type: AgonyScene, every: 3, rest: 40, calm: 5 },
    solid: { picture: AgonyPicture, script: AGONY_SCRIPT, score: AGONY_SCORE, scores: [AGONY_SCORE, AGONY_SHORT_SCORE] },
  },
};
