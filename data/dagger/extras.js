import { LiveWire } from '../../entities/passives/LiveWire.js';
import { LongChain } from '../../entities/passives/LongChain.js';
import { NeverThere } from '../../entities/passives/NeverThere.js';
import { DAGGER_GLYPHS } from './glyphs.js';

export const DAGGER_CHAIN_EXTRAS = {
  longChain: {
    type: LongChain,
    name: 'Long Chain',
    glyph: DAGGER_GLYPHS.longChain,
    label: 'Carry over',
    text: {
      standard: 'When the chained enemy dies, the chain goes to the nearest one within reach and starts again. With nobody near, it waits {wait}s.',
      simple: 'When the chained enemy dies, the chain takes the next one.',
    },
    reach: 300,
    wait: 3,
  },
};

export const DAGGER_WIRE_EXTRAS = {
  liveWire: {
    type: LiveWire,
    name: 'Gone in a Flash',
    glyph: DAGGER_GLYPHS.liveWire,
    label: 'Speed',
    text: {
      standard: 'Outside a fight, hold dash for {hold}s to call lightning down on yourself: for {lasts}s you run {bonus} px/s faster and enemies can’t see you, even while you stand still, and you run through them. Giving or taking a hit ends it, and then dash needs its usual rest.',
      simple: 'No fight? Hold dash. Lightning strikes you. You run very fast, and enemies can’t see you.',
    },
    hold: 0.5,
    bonus: 1000,
    lasts: 3,
    fade: { lasts: 1 },
    gather: { name: 'wireGather', least: 0.2 },
    call: { sound: 'wireCall' },
    aura: { name: 'wireAura' },
    crackle: { sound: 'wireCrackle' },
    end: { sound: 'wireEnd' },
    run: { launch: { sound: 'wireLaunch' }, stop: { sound: 'wireStop' } },
  },
  neverThere: {
    type: NeverThere,
    name: 'Never There',
    glyph: DAGGER_GLYPHS.neverThere,
    label: 'Confusion',
    text: {
      standard: 'From the second cut in a row on, white attacks miss you until {lasts}s after your last cut. A boss falls for it at most every {bossRest}s. Red, gold and blue attacks still hit.',
      simple: 'Keep cutting, and white attacks miss you. Red, gold and blue still hit.',
    },
    hits: ['normal'],
    lasts: 0.5,
    passes: 0.3,
    bossRest: 3,
    sound: 'neverThere',
    miss: { text: 'Miss!', color: '#c3d4f2' },
    lost: { text: '?', size: 26, color: '#ffffff', outlineWidth: 4, offset: 36, pop: { scale: 1.6, duration: 0.12 }, drift: 6, lifetime: 0.7, fadeStart: 0.4 },
  },
};
