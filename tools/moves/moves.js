const drink = (id, name, blood, zoom, more = {}) => ({ id, name, blood, zoom, steps: [[0.7, 'hold'], [{ charged: true }, 'release'], [3.6, 'end']], ...more });

const REAPER_MOVES = [
  drink('drain', 'DRAIN!', 0.18, 0.92),
  drink('wild', 'DRAIN! in Agony Divine', 0.18, 0.8, { needs: 3, steps: [[0.6, 'rage'], [0.1, 'hold'], [{ charged: true }, 'release'], [3.6, 'end']] }),
  drink('gulp', 'Gulp', 0.12, 1.2),
  drink('sip', 'Sip', 0.06, 1.4),
  { id: 'swings', name: 'Three swings', blood: 0, zoom: 1.5, steps: [[0.7, 'tap'], [0.46, 'tap'], [0.46, 'tap'], [1.3, 'end']] },
  { id: 'butchery', name: 'Butchery', blood: 0, zoom: 1.4, needs: 1, steps: [[0.7, 'tap'], [0.46, 'tap'], [0.46, 'tap'], [0.46, 'skill'], [0.48, 'skill'], [0.48, 'skill'], [1.5, 'end']] },
  { id: 'counter', name: 'Butchery with a dodge', blood: 0, zoom: 1.3, needs: 1, steps: [[0.5, 'tap'], [0.46, 'tap'], [0.46, 'tap'], [0.1, 'attack', 'red'], [{ before: 0.1 }, 'dash'], [0.4, 'skill'], [0.48, 'skill'], [1.6, 'end']] },
  { id: 'slip', name: 'Combo hit by red', blood: 0.06, zoom: 1.3, needs: 1, steps: [[0.5, 'tap'], [0.46, 'tap'], [0.46, 'tap'], [0.1, 'attack', 'red'], [2.4, 'tap'], [0.46, 'skill'], [0.48, 'skill'], [0.48, 'skill'], [1.6, 'end']] },
  { id: 'hook', name: 'Hook', blood: 0, zoom: 1.5, steps: [[0.5, 'attack', 'gold'], [{ before: 0.24 }, 'guard'], [1.7, 'end']] },
];

const RONIN_MOVES = [
  { id: 'cuts', name: 'Four cuts', moon: 0, zoom: 1.7, steps: [[0.7, 'tap'], [0.52, 'tap'], [0.52, 'tap'], [0.52, 'tap'], [1.3, 'end']] },
  { id: 'crescent', name: 'Crescent draw', moon: 2, zoom: 1.5, steps: [[0.7, 'hold'], [{ charged: true }, 'release'], [1.5, 'end']] },
  { id: 'half', name: 'Half draw', moon: 4, zoom: 1.2, steps: [[0.7, 'hold'], [{ charged: true }, 'release'], [1.6, 'end']] },
  { id: 'full', name: 'Full draw', moon: 6, zoom: 0.92, steps: [[0.7, 'hold'], [{ charged: true }, 'release'], [1.9, 'end']] },
  { id: 'dodge', name: 'Dodge and dash cut', moon: 0, zoom: 1.5, steps: [[0.5, 'attack', 'red'], [{ before: 0.1 }, 'dash'], [0.34, 'tap'], [1.4, 'end']] },
  { id: 'parry', name: 'Parry', moon: 0, zoom: 1.6, steps: [[0.5, 'attack', 'gold'], [{ before: 0.24 }, 'guard'], [1.7, 'end']] },
  { id: 'perfect', name: 'Perfect parry', moon: 0, zoom: 1.5, steps: [[0.5, 'attack', 'gold'], [{ before: 0.07 }, 'guard'], [2.1, 'end']] },
  { id: 'skill', name: 'Skill (E) in 2D', moon: 0, zoom: 1.2, needs: 2, flat: true, steps: [[0.7, 'skill'], [2.2, 'end']] },
  { id: 'solid', name: 'Skill (E) in 3D', moon: 0, zoom: 1.2, needs: 2, flat: false, steps: [[{ loaded: true }, 'skill'], [2.2, 'end']] },
  { id: 'again', name: 'Skill used twice', moon: 0, zoom: 1.2, needs: 2, flat: true, steps: [[0.7, 'skill'], [0.7, 'renew'], [0.05, 'skill'], [2, 'end']] },
];

const charged = (id, name, current, zoom, more = {}) => ({ id, name, current, zoom, steps: [[0.7, 'hold'], [{ charged: true }, 'release'], [1.7, 'end']], ...more });

const ASSASSIN_MOVES = [
  { id: 'string', name: 'Four clicks', current: 0.5, zoom: 1.4, steps: [[0.7, 'tap'], [0.36, 'tap'], [0.36, 'tap'], [0.36, 'tap'], [1.4, 'end']] },
  { id: 'backstab', name: 'Perfect parry and Backstab', current: 0, zoom: 1.4, steps: [[0.5, 'attack', 'gold'], [{ before: 0.07 }, 'guard'], [0.4, 'tap'], [0.36, 'tap'], [1.5, 'end']] },
  { id: 'reel', name: 'Perfect dodge and Reel In', current: 0, zoom: 1.2, steps: [[0.5, 'attack', 'red'], [{ before: 0.1 }, 'dash'], [0.34, 'tap'], [0.36, 'tap'], [1.5, 'end']] },
  charged('spark', 'Spark', 1 / 3, 1.3),
  charged('surge', 'Surge', 2 / 3, 1.2),
  charged('bolt', 'Black Bolt', 1, 1),
  { id: 'clone', name: 'Second Shadow', current: 0, zoom: 1.1, needs: 1, steps: [[0.5, 'attack', 'gold'], [{ before: 0.24 }, 'guard'], [5.4, 'end']] },
  { id: 'shackle', name: 'Shackle and Snap', current: 0, zoom: 1.1, needs: 2, far: 110, steps: [[0.7, 'skill'], [1.2, 'tap'], [0.36, 'tap'], [0.36, 'tap'], [0.36, 'tap'], [1, 'skill'], [1.6, 'end']] },
  { id: 'late', name: 'Snap in the last second', current: 0, zoom: 1.1, needs: 2, far: 110, steps: [[0.7, 'skill'], [7.5, 'skill'], [1.6, 'end']] },
  { id: 'slip', name: 'Slipping through a red attack', current: 0, zoom: 1.1, needs: 2, steps: [[0.5, 'attack', 'red'], [{ before: 0.12 }, 'skill'], [0.5, 'tap'], [0.36, 'tap'], [1.6, 'end']] },
  { id: 'over', name: 'The chain runs out', current: 0, zoom: 1.1, needs: 2, far: 110, steps: [[0.7, 'skill'], [9.4, 'end']] },
];

export const MOVES = { katana: RONIN_MOVES, scythe: REAPER_MOVES, dagger: ASSASSIN_MOVES };

export const LOOKS = {
  dagger: [['Assassin', []], ['Shadowbound', ['shadowbound']], ['Stormbound', ['shadowbound', 'stormbound']], ['Umbra', ['shadowbound', 'stormbound', 'umbra']]],
  scythe: [['Reaper', []], ['Laughing Reaper', ['laughing']], ['Crimson Psycho', ['laughing', 'psycho']], ['Death', ['laughing', 'psycho', 'death']]],
  katana: [['Ronin', []], ['Duelist', ['duelist']], ['Blademaster', ['duelist', 'blademaster']], ['Kensei', ['duelist', 'blademaster', 'kensei']]],
  melee: [['Swordsman', []], ['Knight', ['knight']], ['Paladin', ['knight', 'paladin']], ['Dawnbringer', ['knight', 'paladin', 'dawnbringer']]],
};

export const SPEEDS = [[1, 'Full speed'], [0.5, 'Half'], [0.2, 'A fifth']];

export const CROWD = [[-86, -58], [92, -40], [58, -128]];
