export const COMBO_SIGN = {
  names: {
    wound: 'Open Wound!',
    butchery: 'Butchery!',
    payback: 'Payback!',
    encore: 'Encore!',
    dropped: 'Dropped',
    lost: 'Lost',
  },
  steps: { sound: 'comboStep', pitch: 1.122, click: 0.5, cut: 1 },
  finish: ['comboDone', 'comboDoneTwo', 'comboDoneThree'],
  drop: 'comboDrop',
  slip: 'comboSlip',
  counter: 'comboCounter',
  place: { offsets: [60, -122, 100, -162], half: 84, tall: 17, over: 76, under: 18, lift: 112, follow: 16 },
  mark: { gap: 17, size: 7, pop: 0.16, grow: 0.9, rest: 0.3, broken: 0.6, fall: 260 },
  name: { size: 25, big: 38, count: 6, most: 3, slide: 46, enter: 0.09, hold: 0.62, leave: 0.26, line: 5, cut: 0.62, drop: 21 },
  colors: { bone: '#efe6d8', edge: '#2b0308', blood: '#7d101c', light: '#c2313c', gray: '#a39b9c', dark: '#1a1516' },
};
