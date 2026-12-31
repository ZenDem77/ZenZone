export const SETTINGS_TABS = [
  { id: 'sound', name: { standard: 'Sound', simple: 'Sound' }, rows: ['volume', 'music'] },
  { id: 'graphics', name: { standard: 'Graphics', simple: 'Graphics' }, rows: ['quality', 'frameRate', 'cinematics', 'shake', 'flashes', 'fullscreen'] },
  { id: 'game', name: { standard: 'Game', simple: 'Game' }, rows: ['simple', 'companion', 'language', 'frameReadout'] },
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
  frameRate: {
    control: 'choice',
    wide: true,
    name: { standard: 'Frame rate (FPS)', simple: 'Pictures per second' },
    note: { standard: 'Up to {refresh} on this screen', simple: 'This screen shows up to {refresh}' },
    auto: { standard: 'Picked for this device: {rate}', simple: 'Picked for you: {rate}' },
    options: [
      { value: 'auto', name: { standard: 'Auto', simple: 'Auto' } },
      { value: '30', name: { standard: '30', simple: '30' } },
      { value: '60', name: { standard: '60', simple: '60' } },
      { value: '120', name: { standard: '120', simple: '120' } },
      { value: 'unlimited', name: { standard: 'Unlimited', simple: 'No limit' } },
    ],
  },
  frameReadout: { control: 'switch', name: { standard: 'Show FPS', simple: 'Show speed' }, note: { standard: 'Frame rate, frame time and long frames', simple: 'How fast the game is running' } },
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
