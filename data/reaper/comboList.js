const row = (rank, name, keys, standard, simple) => ({ rank, name, keys, text: { standard, simple } });

const note = {
  standard: 'Mouse: click. Mouse with drops: hold. The number is the total damage to one enemy, without wounds. Others around it take less.',
  simple: 'Mouse: click. Mouse with drops: hold. A bigger number hits harder.',
  touch: {
    standard: 'Scythe: tap attack. Scythe with drops: hold it. Square: skill button. The number is the total damage to one enemy, without wounds. Others around it take less.',
    simple: 'Scythe: tap attack. With drops: hold. Square: skill button. A bigger number hits harder.',
  },
};
const text = { standard: 'Try the combos from the list. The dummy does not hit back.', simple: 'Try the combos from the list.' };
const page = (...rows) => ({ note, text, rows });

export const REAPER_COMBOS = {
  id: 'combos',
  title: { standard: 'Combos', simple: 'Combos' },
  goal: { count: 0 },
  yard: { attack: false, blood: 0.18 },
  pages: [
    page(
      row(0, 'Three Swings', ['click', 'click', 'click'], 'The third swing hits all around you and spills {costPct}% of your HP.', 'The third swing hits all around you.'),
      row(0, 'Sip', ['hold1'], 'Needs {lowPct}% spilled blood. Small, quick and weak: only for a little HP right now.', 'Small and weak. Heals a little.'),
      row(0, 'Gulp', ['hold2'], 'Needs {halfPct}% spilled blood. Better, but still far from a Drain.', 'Better, but not the best one yet.'),
      row(0, 'Drain', ['hold3'], 'Needs {fullPct}% spilled blood. Huge, and by far your hardest hit. It gives back the HP it uses.', 'Your hardest hit. Heals the most.'),
    ),
    page(
      row(1, 'Pounce', ['skill'], 'A leap to the enemy. It counts as your first swing, so go on with the second.', 'Leap to the enemy, then go on with swing two.'),
      row(1, 'Carve', ['click', 'skill'], 'A quick extra cut. Go on with the second swing.', 'One extra cut, then go on with swing two.'),
      row(1, 'Open Wound', ['click', 'click', 'skill', 'skill'], 'Wounds for {woundTime}s: you deal {woundPct}% more damage to it, and it cannot heal.', 'Wounds the enemy: it takes more damage and cannot heal.'),
      row(1, 'Butchery', ['click', 'click', 'click', 'skill', 'skill', 'skill'], 'Your heaviest cuts. Wound the enemy first.', 'Very heavy cuts. Wound the enemy first.'),
    ),
    page(
      row(1, 'Payback', ['dodge', 'skill', 'skill'], 'Open Wound without the clicks, within {grace}s after a perfect dodge or a hook.', 'After a perfect dodge or a hook, just press E twice.'),
      row(1, 'Wound, then Butchery', ['click', 'click', 'skill', 'skill', 'click', 'click', 'skill', 'skill', 'skill'], 'After a wound you are already at the second swing, so two clicks are enough.', 'After a wound you need one click less.'),
      row(1, 'Carve, then Butchery', ['click', 'skill', 'click', 'click', 'skill', 'skill', 'skill'], 'Butchery with one cut more on the way.', 'Butchery with one more cut.'),
      row(2, 'Encore', ['hold3', 'skill', 'skill', 'skill'], 'Finish any combo before the Drain, then press E within {encoreTime}s: Butchery without the clicks.', 'Do any combo, then this.'),
    ),
    page(
      row(1, 'The Long Way', ['click', 'click', 'skill', 'skill', 'click', 'click', 'skill', 'skill', 'skill', 'click', 'skill', 'click', 'click', 'skill', 'skill', 'skill', 'hold3'], 'Wound, Butchery, Carve, Butchery, Drain. This is how you hit the hardest.', 'All your combos in a row. This is the best way to fight.'),
      row(2, 'All of It', ['click', 'click', 'skill', 'skill', 'click', 'click', 'skill', 'skill', 'skill', 'click', 'skill', 'click', 'click', 'skill', 'skill', 'skill', 'hold3', 'skill', 'skill', 'skill'], 'The Long Way with an Encore at the end. Then start again.', 'The same, and then E three more times.'),
    ),
  ],
};

export const COMBO_PAGE = {
  note: { top: 84, size: 13, room: 34 },
  rows: { top: 137, height: 95, gap: 22 },
  name: { size: 18, level: 13, space: 10 },
  total: { size: 20 },
  keys: { top: 12, size: 20, gap: 4, turn: 7, line: 1.6, ink: '#24120f', fill: '#efe5d2', blood: '#7d101c' },
  text: { top: 38, size: { standard: 14, simple: 16 }, room: 40, line: 1.2 },
  rule: { below: 15, opacity: 0.45 },
  sign: { width: 1.7, long: 0.85, step: 0.55, line: 2.4 },
};
