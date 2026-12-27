export const SETTINGS_TABS = [
  { id: 'sound', name: { standard: 'Sound', simple: 'Sound' }, rows: ['volume', 'music'] },
  { id: 'graphics', name: { standard: 'Graphics', simple: 'Graphics' }, rows: ['quality', 'cinematics', 'shake', 'flashes', 'fullscreen'] },
  { id: 'game', name: { standard: 'Game', simple: 'Game' }, rows: ['simple', 'companion', 'language'] },
];

export const SETTINGS_ROWS = {
  volume: { control: 'slider', name: { standard: 'Volume', simple: 'Volume' }, note: { standard: 'Everything you hear. Keys: M, − and =', simple: 'How loud the game is. Keys: M, − and =', touch: { standard: 'Everything you hear', simple: 'How loud the game is' } } },
  music: { control: 'slider', name: { standard: 'Music', simple: 'Music' }, note: { standard: 'Only the music', simple: 'How loud the music is' } },
  quality: {
    control: 'choice',
    name: { standard: 'Graphics quality', simple: 'Graphics quality' },
    note: { standard: 'High shows everything. Low runs fastest.', simple: 'Low makes the game faster.' },
    auto: { standard: 'Auto suits this device. Now: {level}', simple: 'Auto picks for you. Now: {level}' },
    options: [
      { value: 'auto', name: { standard: 'Auto', simple: 'Auto' } },
      { value: 'high', name: { standard: 'High', simple: 'High' } },
      { value: 'medium', name: { standard: 'Medium', simple: 'Medium' } },
      { value: 'low', name: { standard: 'Low', simple: 'Low' } },
    ],
  },
  cinematics: { control: 'switch', sides: ['2D', '3D'], name: { standard: 'Cinematics', simple: 'Big scenes' } },
  shake: {
    control: 'choice',
    name: { standard: 'Screen shake', simple: 'Screen shake' },
    note: { standard: 'How much hits move the camera', simple: 'How much the screen shakes' },
    options: [
      { value: 0, name: { standard: 'Off', simple: 'Off' } },
      { value: 0.25, name: { standard: '25%', simple: '25%' } },
      { value: 0.5, name: { standard: '50%', simple: '50%' } },
      { value: 0.75, name: { standard: '75%', simple: '75%' } },
      { value: 1, name: { standard: '100%', simple: '100%' } },
    ],
  },
  flashes: { control: 'switch', name: { standard: 'Softer flashes', simple: 'Softer flashes' }, note: { standard: 'Dims bright flashes on the screen', simple: 'Makes bright flashes weaker' } },
  fullscreen: { control: 'switch', name: { standard: 'Fullscreen', simple: 'Full screen' }, note: { standard: 'Fills the whole screen', simple: 'Fills the whole screen' } },
  simple: { control: 'switch', name: { standard: 'Simple Mode', simple: 'Simple Mode' }, note: { standard: 'Shorter texts with easier words', simple: 'Short texts with easy words' } },
  companion: { control: 'switch', name: { standard: 'Show companion', simple: 'Show your friend' }, note: { standard: 'Hiding her keeps her help', simple: 'She still helps when hidden' } },
  language: { control: 'switch', name: { standard: 'Strong language', simple: 'Bad words' }, note: { standard: 'The Reaper swears when he drops a combo', simple: 'The Reaper says bad words' } },
};
