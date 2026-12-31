const row = (rank, name, keys, standard, simple) => ({ rank, name, keys, text: { standard, simple } });
const page = (note, standard, ...rows) => ({ note, text: { standard, simple: 'Try the combos from the list.' }, rows });

const FOLLOW_NOTE = {
  standard: 'Arrows: dash. Mouse: click. The number is the total damage to one enemy when you block or dodge in the last moment.',
  simple: 'Arrows: dash. Mouse: click. A bigger number hits harder.',
  touch: {
    standard: 'Crossed daggers: guard. Arrows: dash. One dagger: tap attack. % is the total damage when you guard or dodge in the last moment.',
    simple: 'Crossed daggers: guard. Arrows: dash. One dagger: tap attack. A bigger number hits harder.',
  },
};

const PLACE_NOTE = {
  standard: 'Only inside Nowhere to Run. Mouse: click. The number is the total damage to one enemy.',
  simple: 'Only inside Nowhere to Run. Mouse: click. A bigger number hits harder.',
  touch: {
    standard: 'Only inside Nowhere to Run. Dagger: tap attack. Square: tap the skill. % is the total damage to one enemy.',
    simple: 'Only inside Nowhere to Run. Dagger: tap attack. Square: tap the skill. A bigger number hits harder.',
  },
};

export const DAGGER_COMBOS = {
  id: 'linkCombos',
  title: { standard: 'Combos', simple: 'Combos' },
  goal: { count: 0 },
  yard: { attack: { types: ['gold', 'red'], style: 'slash' }, ultimate: true, current: 1 },
  pages: [
    page(
      FOLLOW_NOTE,
      'Block or dash, then attack twice.',
      row(0, 'Backstab', ['guard', 'click', 'click'], 'Block, then attack twice within {followTime}s. The first throws your chain, the second appears behind the enemy.', 'Block an attack, then attack twice.'),
      row(0, 'Reel In', ['dodge', 'click', 'click'], 'Dash out of an attack, then attack twice within {followTime}s. The chain pulls you back to the enemy.', 'Dash out of an attack, then attack twice.'),
    ),
    page(
      PLACE_NOTE,
      'Press Q and try the three rows.',
      row(3, 'Thousand Cuts', ['click', 'click', 'click', 'skill'], 'The last cut becomes many small ones. The best row while your target still has a lot of HP.', 'The best row while the enemy still has a lot of HP.'),
      row(3, 'Gallows', ['click', 'skill', 'click', 'skill'], 'Chains pull your target up. The first one keeps the place open for {gallowsTime}s more.', 'The first one gives you a little more time.'),
      row(3, 'Execution', ['skill', 'skill', 'click', 'click'], 'Below {executionPct}% HP the last cut hits twice as hard.', 'Hits twice as hard when the enemy is almost dead.'),
    ),
  ],
};

export const DAGGER_COMBO_VIDEO = {
  presses: ['tap', 'skill', 'space', 'dash'],
  end: 1.5,
  attack: 0.6,
  block: 0.1,
  dodge: 0.12,
  step: 0.16,
  follow: [0.55, 0.46],
  place: { first: 0.6, pace: 0.36 },
  scenes: {
    guard: { zoom: 0.8, at: [-48, 14], foes: [[54, 14]] },
    dodge: { zoom: 0.8, at: [-20, 14], foes: [[82, 14]] },
    place: { zoom: 0.74, at: [-60, 34], foes: [[70, 34]], open: true },
  },
};
