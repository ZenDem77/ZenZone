import { Cinderfall } from '../../entities/ultimates/Cinderfall.js';
import { Stillwater } from '../../entities/ultimates/Stillwater.js';
import { CinderArt } from '../../cinematics/ultimates/CinderArt.js';
import { StillwaterArt } from '../../cinematics/ultimates/StillwaterArt.js';
import { CinderPlay } from '../../cinematics/ultimates/solid/plays/CinderPlay.js';
import { StillwaterPlay } from '../../cinematics/ultimates/solid/plays/StillwaterPlay.js';
import { CINDER_SCRIPT } from '../ultimates/cinder.js';
import { STILLWATER_SCRIPT } from '../ultimates/stillwater.js';
import { PATH_GLYPHS } from './glyphs.js';

export const MAGE_FINALS = {
  cataclyst: {
    id: 'cataclyst',
    name: 'Cataclyst',
    glyph: PATH_GLYPHS.meteor,
    ultimate: {
      type: Cinderfall,
      name: 'Cinderfall',
      kind: 'Offense, area',
      text: {
        standard: 'A burning meteor hits your target for {multiplier%} damage within {radius}px. Survivors keep {burns} burns for {burnTime}s, even through lightning.',
        simple: 'A huge burning rock falls from the sky. Enemies keep burning after it.',
      },
      chargeHits: 50,
      cooldown: 30,
      multiplier: 10,
      radius: 340,
      castRange: 350,
      castLeast: 215,
      aimed: true,
      burns: 3,
      burnTime: 6,
      sound: 'cinderfall',
      colors: { paper: '#fff1dc', ink: '#5a1d0c', core: '#fffaf0', mid: '#ffb066', deep: '#d9541e', dark: '#1a0c0a' },
      solid: { play: CinderPlay, script: CINDER_SCRIPT },
      art: {
        type: CinderArt,
        seed: 7101,
        strikes: { count: 0, last: 0.62, size: 270, life: 0.3, width: 22, span: 3.4 },
        beams: [-Math.PI / 2 - 0.42],
        rays: 30,
        burstLife: 0.6,
        meteor: 170,
        fall: 1050,
        lean: -480,
        pebbles: 12,
        pebbleLife: 0.24,
        rocks: 26,
        cracks: 13,
      },
    },
  },
  winterborn: {
    id: 'winterborn',
    name: 'Winterborn',
    glyph: PATH_GLYPHS.frozenWave,
    ultimate: {
      type: Stillwater,
      name: 'Stillwater',
      kind: 'Offense, control',
      text: {
        standard: 'A giant wave runs {length}px toward your target, freezes solid and shatters for {multiplier%} damage. Survivors are frozen for {freeze}s.',
        simple: 'A giant wave freezes and breaks. Enemies left are frozen.',
      },
      chargeHits: 47,
      cooldown: 30,
      multiplier: 10,
      aimed: true,
      length: 760,
      width: 340,
      freeze: 1.5,
      sound: 'stillwater',
      colors: { paper: '#eefaff', ink: '#12305c', core: '#ffffff', mid: '#a9dcf2', deep: '#3f7fc0', dark: '#081026' },
      solid: { play: StillwaterPlay, script: STILLWATER_SCRIPT },
      art: {
        type: StillwaterArt,
        seed: 7202,
        strikes: { count: 0, last: 0.7, size: 280, life: 0.3, width: 24, span: 4 },
        beams: [0.1],
        rays: 0,
        burstLife: 0.6,
        jets: 11,
        jetLife: 0.34,
        crest: 210, bow: 130, claw: 74,
        facets: 26,
        shards: 44,
      },
    },
  },
};
