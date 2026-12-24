export const KEEPSAKES = {
  matt: {
    name: { standard: 'Amber Acorn', simple: 'Amber Acorn' },
    from: { standard: 'From Matt. It’s still warm.', simple: 'From Matt.' },
    wear: { standard: 'Acorn cap', simple: 'Acorn cap' },
    colors: { main: '#e8a04c', dark: '#8a5528', light: '#ffd79a' },
  },
  qyrie: {
    name: { standard: 'Half-Moon Clasp', simple: 'Half-Moon Clasp' },
    from: { standard: 'From Qyrie. The other half was never found.', simple: 'From Qyrie.' },
    wear: { standard: 'Moon clip', simple: 'Moon clip' },
    colors: { main: '#f1ead2', dark: '#8c8672', light: '#ffffff' },
  },
  terence: {
    name: { standard: 'Frozen Scarf Pin', simple: 'Frozen Scarf Pin' },
    from: { standard: 'From Terence. The frost on it never melts.', simple: 'From Terence.' },
    wear: { standard: 'Tiny scarf', simple: 'Tiny scarf' },
    colors: { main: '#a9dccf', dark: '#4c7f78', light: '#eefff9' },
  },
  frank: {
    name: { standard: 'Sunbaked Straw', simple: 'Sunbaked Straw' },
    from: { standard: 'From Frank. It smells of summer.', simple: 'From Frank.' },
    wear: { standard: 'Straw hat', simple: 'Straw hat' },
    colors: { main: '#e6c877', dark: '#94733a', light: '#fff0bd' },
  },
  zen: {
    name: { standard: 'Folded Paper Smile', simple: 'Folded Paper Smile' },
    from: { standard: 'From Zen. Someone folded it a long time ago.', simple: 'From Zen.' },
    wear: { standard: 'Paper flower', simple: 'Paper flower' },
    colors: { main: '#fbf6ea', dark: '#8d8478', light: '#ffffff' },
  },
};

export const KEEPSAKE_IDS = Object.keys(KEEPSAKES);

export const KEEPSAKE_TEXT = {
  shelf: { standard: 'Keepsakes', simple: 'Keepsakes' },
  missing: { standard: 'Something is missing here.', simple: 'Not found yet.' },
};

export const KEEPSAKE_VIEW = {
  shown: { duration: 3.4, rise: 46, above: 70, radius: 20, fade: 0.4, glow: 90, nameDrop: 44, size: 20, small: 15 },
  missing: { fill: '#2b2436', opacity: 0.34 },
  outline: '#2b1d2b',
};
