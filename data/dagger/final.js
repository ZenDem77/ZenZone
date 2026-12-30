import { DaggerSolid } from '../../cinematics/dagger/solid/DaggerSolid.js';
import { LastLinkPlay } from '../../cinematics/dagger/solid/LastLinkPlay.js';
import { NowherePlay } from '../../cinematics/dagger/solid/NowherePlay.js';
import { LastLinkScene } from '../../cinematics/dagger/LastLinkScene.js';
import { NowhereScene } from '../../cinematics/dagger/NowhereScene.js';
import { NowhereToRun } from '../../entities/ultimates/NowhereToRun.js';
import { DAGGER_GLYPHS } from './glyphs.js';
import { LAST_LINK_SCORES } from './lastLinkScore.js';
import { DAGGER_SCENES } from './scenes.js';
import { LAST_LINK_SCRIPT, NOWHERE_SCRIPT } from './solid.js';

const LAST_LINK = {
  name: 'Last Link',
  glyph: DAGGER_GLYPHS.lastLink,
  multipliers: [6, 8, 10, 12, 15],
  others: 5,
  split: [0.7, 0.3],
  notBefore: 1,
  stun: 1,
  scene: { type: LastLinkScene },
  solid: { picture: DaggerSolid, play: LastLinkPlay, script: LAST_LINK_SCRIPT, scores: LAST_LINK_SCORES, trial: LastLinkPlay.trial },
};

export const DAGGER_FINAL = {
  id: 'umbra',
  name: 'Umbra',
  glyph: DAGGER_GLYPHS.nowhere,
  ultimate: {
    type: NowhereToRun,
    name: 'Nowhere to Run',
    glyph: DAGGER_GLYPHS.nowhere,
    kind: 'Area, control',
    text: {
      standard: 'For {lasts}s nobody within {radius}px can move or attack, and they take {bonusPct}% more damage. You cannot walk either, only dash through your target with your attacks, and nothing can hurt you. With three full links, press Q again to end it with Last Link.',
      simple: 'For {lasts}s nobody near you can move or attack. Cut as fast as you can. With a full bar, press Q again for Last Link.',
      touch: {
        standard: 'For {lasts}s nobody within {radius}px can move or attack, and they take {bonusPct}% more damage. You cannot walk either, only dash through your target with your attacks, and nothing can hurt you. With three full links, tap the ultimate again to end it with Last Link.',
        simple: 'For {lasts}s nobody near you can move or attack. Cut as fast as you can. With a full bar, tap the ultimate again for Last Link.',
      },
    },
    chargeHits: 42,
    cooldown: 30,
    castRange: 340,
    radius: 420,
    reloadSlack: 24,
    lasts: 6,
    warning: 1.5,
    bonus: 0.2,
    last: LAST_LINK,
    scene: { type: NowhereScene, calm: DAGGER_SCENES.calm },
    solid: { picture: DaggerSolid, play: NowherePlay, script: NOWHERE_SCRIPT, trial: NowherePlay.trial },
    colors: { paper: '#dfe8f7', ink: '#04050d', core: '#eef8ff', mid: '#8fd2ff', deep: '#1f4aa8', dark: '#060918' },
  },
  extras: {
    lastLink: {
      name: LAST_LINK.name,
      label: 'Second ultimate',
      damage: LAST_LINK.multipliers[0],
      others: LAST_LINK.others,
      text: {
        standard: 'Press Q again in Nowhere to Run, with three full links. Your shadows strike your target one after another, then you cut through for {damage%} damage, and for {others%} on the others. That ends it.',
        simple: 'Press Q again in Nowhere to Run when your bar is full. Your shadows strike first, then you.',
        touch: {
          standard: 'Tap the ultimate again in Nowhere to Run, with three full links. Your shadows strike your target one after another, then you cut through for {damage%} damage, and for {others%} on the others. That ends it.',
          simple: 'Tap the ultimate again in Nowhere to Run when your bar is full. Your shadows strike first, then you.',
        },
      },
    },
  },
};
