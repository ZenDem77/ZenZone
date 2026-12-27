const shake = (magnitude, duration = 0.14) => ({ magnitude, duration, decay: true });

const cut = (settings) => ({ hit: 0.1, reach: 150, arcDegrees: 170, multiplier: 0.65, stop: 0.04, shake: shake(4), sound: 'scytheRip', ...settings });

export const CHAIN_CUTS = {
  carve: cut({ move: 'carve', hit: 0.09, multiplier: 0.5, arcDegrees: 140, mark: 1.1, sound: 'scytheCarve', wild: { reach: 210 } }),
  pounce: cut({ move: 'pounce', multiplier: 0.3, hit: 0.16, arcDegrees: 150, mark: 0, sound: 'scythePounce', shake: shake(5), leap: { distance: 180, travel: 0.15, gap: 10, easePower: 2 }, wild: { move: 'wildPounce', leap: { distance: 260, travel: 0.17, gap: 10, easePower: 2 }, reach: 190 } }),
  wound1: cut({ move: 'wound1', mark: -0.75, wild: { reach: 210 } }),
  wound2: cut({ move: 'wound2', hit: 0.12, mark: 0.75, sound: 'scytheRipBack', stop: 0.07, shake: shake(7), opens: true, wild: { reach: 210 } }),
  butchery1: cut({ move: 'butchery1', multiplier: 0.85, mark: 0.4, wild: { move: 'wildButchery1', reach: 230 } }),
  butchery2: cut({ move: 'butchery2', multiplier: 0.85, mark: -0.4, sound: 'scytheRipBack', stop: 0.05, shake: shake(6), wild: { move: 'wildButchery2', reach: 230 } }),
  butchery3: cut({ move: 'butchery3', hit: 0.15, multiplier: 0.95, arcDegrees: 230, mark: 1.5, sound: 'scytheChop', stop: 0.1, shake: shake(10, 0.17), zoom: { peak: 1.03, inTime: 0.04, outTime: 0.24 }, wild: { move: 'wildButchery3', reach: 230, zoom: { peak: 1.06, inTime: 0.04, outTime: 0.3 } } }),
};

export const CHAIN_INTERVAL = 0.45;

export const WILD = { damage: 0.2, shake: 1.6, most: 22, zoom: { peak: 1.045, inTime: 0.04, outTime: 0.26 }, sound: 'scytheWild' };
