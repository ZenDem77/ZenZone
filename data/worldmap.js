export const WORLD_MAP_TEXT = {
  hint: {
    standard: 'Drag to move  ·  Scroll to zoom  ·  Click a mark for details  ·  Click empty ground to pin it  ·  {mapKey} or Esc to close',
    simple: 'Drag to move. Scroll to zoom. {mapKey} closes.', touch: { standard: 'Drag to move  ·  Pinch to zoom  ·  Tap a mark for details  ·  Tap empty ground to pin it', simple: 'Drag to move. Pinch to zoom.' },
  },
  legend: { standard: 'Legend', simple: 'Marks' },
  travel: { standard: 'Travel', simple: 'Go' },
  removePin: { standard: 'Remove pin', simple: 'Remove' },
  inCombat: { standard: 'You can’t travel while enemies are fighting you.', simple: 'Enemies are near. You can’t go now.' },
  entrance: {
    name: { standard: '{bossName}’s entrance', simple: '{bossName}’s door' },
    text: { standard: 'Walk into the portal to face {bossName}. The door locks behind you.', simple: 'Walk in to fight {bossName}.' },
  },
  waypoint: {
    label: { standard: 'Waypoint', simple: 'Waypoint' },
    unlocked: { standard: 'Awake. You can travel here from anywhere on this map, as long as you aren’t fighting.', simple: 'You can go here.' },
    locked: { standard: 'Asleep. Walk up to its stone to wake it, then travel here from the map.', simple: 'Walk to it to wake it.' },
    woken: { standard: '{name} is awake. Press {mapKey} to travel here.', simple: '{name} is awake. Press {mapKey}.' },
  },
  camp: {
    label: { standard: 'Enemy camp', simple: 'Camp' },
    held: { standard: 'Defeat everyone here to open the chest.', simple: 'Beat them all for a chest.' },
    cleared: { standard: 'Cleared. The chest is waiting for you.', simple: 'Get the chest!' },
    opened: { standard: 'Empty for now. Enemies move back in after a few minutes, once you are far away.', simple: 'Empty. They come back later.' },
    done: { standard: '{name} cleared. The chest is open to you.', simple: 'Camp cleared! Get the chest.' },
  },
  biome: {
    snow: { standard: '{name}: snow never stops falling here.', simple: '{name}: a snowy place.' },
    desert: { standard: '{name}: the wind carries the sand.', simple: '{name}: a sandy place.' },
  },
  pin: {
    name: { standard: 'Your pin', simple: 'Your pin' },
    text: { standard: 'Shown on the minimap, or at its edge when it is far away.', simple: 'The small map shows it.' },
  },
  player: { standard: 'You', simple: 'You' },
};
