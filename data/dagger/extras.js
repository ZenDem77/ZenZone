import { LiveWire } from '../../entities/passives/LiveWire.js';
import { LongChain } from '../../entities/passives/LongChain.js';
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
    name: 'Live Wire',
    glyph: DAGGER_GLYPHS.liveWire,
    label: 'Speed',
    text: {
      standard: 'With all three links full, you move {movePct}% faster and dash {dashPct}% farther.',
      simple: 'With a full bar you run faster and dash farther.',
    },
    move: 0.15,
    dash: 0.25,
  },
};
