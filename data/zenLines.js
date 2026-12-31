const line = (text, extra = {}) => ({ text: { standard: text, simple: text }, ...extra });

export const ZEN_LINES = {
  intro: {
    1: [line('Go home.')],
    2: [line('You came back.'), line('They never could.')],
    3: [line('I once… counted five.'), line('Once.', { silent: true })],
  },
  last: [line('You know now.'), line('And you still came.')],
  goOn: [line('Go on.')],
  why: [line('…Why?')],
  praise: [line('…Batak.')],
  plea: [line('…Don’t let her watch.')],
  count: [line('One.'), line('Two.'), line('Three.'), line('Four.'), line('…Five.')],
  rematch: [[line('Did she laugh today?')], [line('Again? …All right.')]],
  named: [line('…Snow.')],
  farewell: [line('Two, then.')],
  go: [line('Go.')],
};

export const ZEN_SPEECH = {
  word: 0.28,
  gap: 0.9,
  hold: 1.1,
  fadeIn: 0.2,
  fadeOut: 0.35,
  rise: 6,
  color: '#efe8ff',
  outline: '#150d26',
  outlineWidth: 6,
  screen: { y: 566, size: 30 },
  near: { size: 23, offset: 58, top: 96 },
  hush: { fade: 0.2, back: 0.7 },
  glance: { 1: { face: 'zenFrozen', time: 1 }, 2: { face: 'zenSlip', time: 1.1, keeps: true, look: { x: -0.7, y: -0.25 } } },
  guest: { x: 165, y: 92 },
  guestFrom: 5,
};
