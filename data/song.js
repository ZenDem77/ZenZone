export const SONG_NOTES = { matt: 523.25, qyrie: 440, terence: 466.16, frank: 392, zen: 349.23 };

export const FRIENDS = ['matt', 'qyrie', 'terence', 'frank'];

export const SONG_CHORDS = {
  F: [174.61, 220, 261.63, 349.23],
  Dm: [146.83, 220, 293.66, 349.23],
  Bb: [116.54, 233.08, 293.66, 349.23],
  C: [130.81, 196, 261.63, 329.63],
  Gm: [98, 233.08, 293.66, 392],
};

export const SONG_VOICES = {
  piano: { tones: [{ type: 'triangle', from: 1, attack: 0.008, decay: 2.8, peak: 0.17 }, { from: 2, attack: 0.006, decay: 1.5, peak: 0.045 }, { from: 3, attack: 0.005, decay: 0.7, peak: 0.016 }] },
  box: { bells: [{ from: 2, ratio: 2.76, index: 0.5, attack: 0.003, decay: 1.5, peak: 0.05 }] },
  strings: { tones: [{ type: 'triangle', from: 1, detune: -7, attack: 1.3, decay: 3.4, peak: 0.022 }, { type: 'triangle', from: 1, detune: 7, attack: 1.5, decay: 3.4, peak: 0.022 }] },
};

const VERSE = [
  { chord: 'F', lead: 'matt' }, { chord: 'Dm', lead: 'qyrie' }, { chord: 'Bb', lead: 'terence' }, { chord: 'C', lead: 'frank' },
];
const ANSWER = [
  { chord: 'Dm', lead: 'matt' }, { chord: 'Bb', lead: 'qyrie' }, { chord: 'Gm', lead: 'terence' }, { chord: 'C', lead: 'frank' },
];
const HOME = { chord: 'F', lead: 'zen' };

export const SONG_SCORES = {
  lonely: { bar: 5, voice: 'box', lead: 1, bars: [{ lead: 'matt' }] },
  distant: { bar: 3.2, voice: 'box', lead: 0.45, loops: true, bars: [{ lead: 'matt' }, { lead: 'qyrie' }, { lead: 'terence' }, { lead: 'frank' }, {}, {}] },
  memory: { bar: 1, voice: 'piano', lead: 0.8, inOrder: true, bars: [] },
  campfire: { bar: 2.6, voice: 'piano', lead: 0.7, strings: 0.8, box: 0.35, loops: true, bars: [...VERSE, { chord: 'C' }] },
  door: { bar: 3.4, voice: 'piano', lead: 0.6, strings: 1, loops: true, bars: [...VERSE, {}] },
  unanswered: { bar: 1.3, voice: 'piano', lead: 0.9, bars: [{ lead: 'matt' }, { lead: 'qyrie' }, { lead: 'terence' }, { lead: 'frank' }] },
  night: { bar: 2.8, voice: 'piano', lead: 0.85, strings: 1, box: 0.5, loops: true, bars: [...VERSE, ...ANSWER, { chord: 'C' }] },
  dawn: { bar: 3, voice: 'piano', lead: 1, strings: 1.1, box: 0.6, bars: [HOME, ...VERSE, ...ANSWER, HOME] },
  home: { bar: 4, voice: 'piano', lead: 1, strings: 1.1, box: 0.6, bars: [HOME] },
  finished: { bar: 2.9, voice: 'piano', lead: 0.7, strings: 0.9, box: 0.45, loops: true, bars: [...VERSE, ...ANSWER, HOME, { chord: 'F' }, {}] },
};

export const SONG_RULES = {
  fadeOut: 0.35,
  reverb: 0.55,
  arpeggio: 4,
  near: 340,
};
