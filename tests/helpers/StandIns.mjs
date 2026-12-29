import { ARENA_BOSSES } from '../../data/arenaBosses/index.js';

const MATT = {
  id: 'matt',
  kind: 'matt',
  level: 75,
  hits: 230,
  rank: 'B',
  finished: false,
  color: '#ffb347',
  sign: 'root',
  floor: { deep: '#0b1026', glow: '#6d5a8f', mist: '#ffcf87' },
  stun: { method: 'bar', time: 12, gains: { normal: 0.008 } },
  hint: { standard: 'Fill his stun bar: parry, evade, dodge, and hit him.', simple: 'Fill the bar to stun him.' },
  stars: [
    { kind: 'win', text: { standard: 'Win the fight', simple: 'Win' } },
    { kind: 'time', need: 120, text: { standard: 'Win within {need} seconds', simple: 'Win in {need}s' } },
    { kind: 'defends', need: 2, text: { standard: 'Parry or evade {need} times', simple: 'Parry or evade {need} times' } },
  ],
};

const FRANK = {
  id: 'frank',
  kind: 'frank',
  level: 75,
  hits: 215,
  rank: 'B',
  finished: false,
  color: '#ffd76b',
  sign: 'sun',
  floor: { deep: '#10102a', glow: '#8a6a55', mist: '#ffe3a0' },
  stun: { method: 'moments', time: 6, at: [0.75, 0.5, 0.25] },
  hint: { standard: 'He is stunned at 75%, 50% and 25% HP.', simple: 'He falls at 75%, 50% and 25% HP.' },
  stars: [
    { kind: 'win', text: { standard: 'Win the fight', simple: 'Win' } },
    { kind: 'unhit', need: 'hands', text: { standard: 'Never get hit by his signature attack', simple: 'Dodge his big attack' } },
    { kind: 'stunHits', need: 7, text: { standard: 'Land {need} hits in one stun', simple: '{need} hits in one stun' } },
  ],
};

const ENTRIES = [MATT, FRANK];

export class StandIns {
  static join() {
    ENTRIES.filter((entry) => !ARENA_BOSSES.includes(entry)).forEach((entry) => ARENA_BOSSES.push(entry));
  }

  static leave() {
    ENTRIES.filter((entry) => ARENA_BOSSES.includes(entry)).forEach((entry) => ARENA_BOSSES.splice(ARENA_BOSSES.indexOf(entry), 1));
  }

  static get(id) {
    return ENTRIES.find((entry) => entry.id === id);
  }
}
