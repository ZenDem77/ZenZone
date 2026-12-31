const TAP = (wait = 0.4) => [wait, 'tap'];
const E = (wait = 0.4) => [wait, 'skill'];
const Q = (wait = 0.5) => [wait, 'ultimate'];
const END = (wait = 1.3) => [wait, 'pause'];
const STRING = [TAP(0.5), TAP(), TAP(), TAP()];
const HOLD = (charged, wait = 0.6) => [[wait, 'hold'], [{ charged }, 'release']];
const BLOCK = [{ before: 0.1 }, 'space'];
const AWAY = [[{ before: 0.12 }, 'dash', -1, 0], [0.16, 'walk', 0, 0]];
const FOLLOW = [TAP(0.55), TAP(0.46)];
const PACE = 0.3;
const ROW = (keys, first = PACE) => [...keys].map((key, index) => (key === 'L' ? TAP : E)(index === 0 ? first : PACE));
const LAP = (wait) => [[wait, 'walk', 1, 0], [0.42, 'walk', 0, -1], [0.1, 'walk', -1, 0], [0.42, 'walk', 0, 1]];
const LATE = ({ player, clock }) => player.pathSkill.isLate(clock);
const CALM = ({ enemies: [foe] }) => foe.state === 'idle';

const NEAR = { zoom: 0.86, at: [-110, 14], foes: [[50, 14]] };
const DUEL = { zoom: 0.8, at: [-48, 14], foes: [[54, 14]] };
const PLACE = { zoom: 0.62, at: [-60, 24], foes: [[80, 24], [150, -70], [-150, -50]] };

export const DAGGER_SCENES = {
  string: { ...NEAR, script: [...STRING, END()] },
  stringDash: { ...NEAR, script: [TAP(0.5), TAP(), [0.36, 'dash', 0, -1], [0.14, 'walk', 0, 0], TAP(0.36), TAP(), END()] },
  shadows: { ...NEAR, zoom: 1.1, at: [-90, 18], foes: [[40, 18]], script: [...STRING, END(1.4)] },
  shadowFill: { ...NEAR, zoom: 1.1, at: [-90, 18], foes: [[40, 18]], current: 0.28, script: [...STRING, TAP(), TAP(), END(1.4)] },
  links: { ...NEAR, zoom: 0.98, at: [-100, 16], foes: [[46, 16]], current: 0.66, script: [...STRING, ...STRING, END(1.4)] },
  linksKept: { ...DUEL, zoom: 0.98, current: 0.67, script: [[0.6, 'attack', 0, 'red'], END(2.6)] },
  spark: { zoom: 0.8, at: [-130, 14], foes: [[40, 14]], current: 0.34, script: [...HOLD(0.34), END(1.4)] },
  surge: { zoom: 0.72, at: [-150, 14], foes: [[40, 14]], current: 0.67, script: [...HOLD(0.54), END(1.5)] },
  black: { zoom: 0.62, at: [-190, 14], foes: [[40, 14]], current: 1, script: [...HOLD(0.74), END(1.6)] },
  backstab: { ...DUEL, script: [[0.6, 'attack', 0, 'gold'], BLOCK, ...FOLLOW, END(1.5)] },
  reel: { ...DUEL, at: [-20, 14], foes: [[82, 14]], script: [[0.6, 'attack', 0, 'red'], ...AWAY, ...FOLLOW, END(1.5)] },
  followPlain: { ...DUEL, at: [-20, 14], foes: [[82, 14]], script: [[0.6, 'attack', 0, 'normal'], ...AWAY, ...FOLLOW, END(1.5)] },
  double: { ...DUEL, zoom: 0.72, at: [-20, 14], foes: [[82, 14]], script: [[0.5, 'attack', 0, 'red'], ...AWAY, [CALM, 'attack', 0, 'normal'], END(2.2)] },
  doubleGone: { ...DUEL, zoom: 0.72, at: [-20, 24], foes: [[82, 24], [96, -58]], script: [[0.4, 'attack', 0, 'red'], ...AWAY, END(5.4)] },
  doubleBolt: { ...DUEL, zoom: 0.66, at: [-20, 14], foes: [[82, 14]], current: 1, script: [[0.5, 'attack', 0, 'red'], ...AWAY, ...HOLD(0.74, 0.5), END(1.8)] },
  doubleBoss: { ...DUEL, zoom: 0.66, at: [-30, 14], foes: [[96, 14, { radius: 50, color: '#4a4560' }]], script: [[0.5, 'attack', 0, 'red'], ...AWAY, [CALM, 'attack', 0, 'gold'], END(2.2)] },
  shackle: { ...NEAR, at: [-140, 14], script: [E(0.5), TAP(0.9), TAP(), TAP(), TAP(), END(1.5)] },
  slip: { ...DUEL, zoom: 0.76, script: [[0.6, 'attack', 0, 'red'], [{ before: 0.14 }, 'skill'], END(2.4)] },
  snap: { ...NEAR, at: [-140, 14], script: [E(0.5), TAP(0.9), TAP(), E(0.7), END(1.5)] },
  snapLate: { ...NEAR, at: [-140, 14], script: [E(0.5), TAP(0.9), TAP(), TAP(), TAP(), [LATE, 'pause'], E(0.45), END(1.6)] },
  carry: { ...NEAR, zoom: 0.76, at: [-150, 26], foes: [[0, 26], [140, -40]], script: [E(0.5), TAP(0.9), TAP(), [0.5, 'fell', 0], END(2)] },
  wire: { zoom: 0.62, at: [-330, 40], foes: [], script: [[0.6, 'sprint', 1, 0], [0.16, 'walk', 0, 0], ...LAP(0.75), ...LAP(0.1), [0.22, 'halt'], END(1.6)] },
  wirePast: { zoom: 0.62, at: [-400, 0], foes: [[60, -46], [150, 48], [250, -40]], script: [[0.6, 'sprint', 1, 0], [0.16, 'walk', 0, 0], [0.75, 'walk', 1, 0], [0.4, 'walk', 0, 0], [0.8, 'walk', 1, 0], [0.24, 'halt'], END(1.1)] },
  never: { ...DUEL, zoom: 0.9, script: [[0.4, 'attack', 0, 'normal'], TAP(0.1), TAP(), TAP(), TAP(), END(1.4)] },
  neverRed: { ...DUEL, zoom: 0.86, script: [TAP(0.5), TAP(), [0.1, 'attack', 0, 'red'], TAP(0.3), ...AWAY, END(1.5)] },
  nowhere: { ...PLACE, zoom: 0.52, script: [Q(0.7), END(2.6)] },
  domainCuts: { ...PLACE, open: true, script: [...ROW('LLELLEEL', 0.6), END(1.4)] },
  domainRow: { ...PLACE, zoom: 0.74, foes: [[70, 34]], open: true, script: [...ROW('LELE', 0.6), END(1.6)] },
  lastLink: { ...PLACE, zoom: 0.5, open: true, current: 1, script: [Q(1.2), END(1.2)] },
  lastLinkRows: { ...PLACE, zoom: 0.5, open: true, script: [...ROW('LELE', 0.5), ...ROW('LLLE'), ...ROW('EELL'), ...ROW('LLLE'), Q(0.4), END(1.2)] },
  order: { ...DUEL, zoom: 0.62, current: 0.5, script: [E(0.5), [0.9, 'attack', 0, 'gold'], BLOCK, ...FOLLOW, TAP(0.5), TAP(), Q(0.6), END(1.6)] },
  orderInside: { ...PLACE, zoom: 0.5, current: 1, script: [...HOLD(0.74, 0.3), Q(0.7), ...ROW('LLLE', 1), ...ROW('LELE'), ...ROW('EELL'), Q(0.5), END(1.2)] },
};
