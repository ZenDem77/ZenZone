export const MENU_TEXT = {
  tagline: { standard: 'Only One Walks Out', simple: 'Only One Walks Out' },
  resume: { standard: 'Continue', simple: 'Continue' },
  newGame: { standard: 'New Game', simple: 'New Game' },
  saves: { standard: 'Saves', simple: 'Saves' },
  tutorial: { standard: 'Tutorial', simple: 'Tutorial' },
  settings: { standard: 'Settings', simple: 'Settings' },
  back: { standard: 'Back', simple: 'Back' },
  done: { standard: 'Done', simple: 'Done' },
};

export const PAUSE_TEXT = {
  title: { standard: 'Paused', simple: 'Paused' },
  resume: { standard: 'Resume', simple: 'Resume' },
  saveExit: { standard: 'Save & Exit', simple: 'Save & Exit' },
  leave: { standard: 'Leave without saving', simple: 'Leave, do not save' },
  unsaved: { standard: 'Not saved: browser storage is full or blocked.', simple: 'Not saved: the browser has no room.' },
  notSaving: { standard: 'The game can’t save: your browser’s storage is full or blocked. Free some space or allow storage for this page, and it will try again.', simple: 'The game can’t save. The browser has no room, or saving is blocked.' },
};

export const CLASS_SELECT_TEXT = {
  title: { standard: 'Who crosses over?', simple: 'Pick your hero' },
  subtitle: { standard: 'Choose your class', simple: 'Choose your class' },
  groups: [
    { value: 'beginner', name: { standard: 'Beginner', simple: 'Beginner' } },
    { value: 'advanced', name: { standard: 'Advanced', simple: 'Advanced' } },
  ],
  strengths: { standard: 'Strengths', simple: 'Good at' },
  defense: { standard: 'Space: {skill}', simple: 'Space: {skill}', touch: { standard: 'Guard button: {skill}', simple: 'Guard button: {skill}' } },
  paths: { standard: 'Can become, at levels {firstUpgradeLevel}, {secondUpgradeLevel} and {finalLevel}', simple: 'Can become, at levels {firstUpgradeLevel}, {secondUpgradeLevel} and {finalLevel}' },
};

export const SAVE_TEXT = {
  title: { standard: 'Your journeys', simple: 'Your saves' },
  subtitle: { standard: 'Open one to see it, or start a new one in an empty slot', simple: 'Pick a save to open it' },
  newTitle: { standard: 'Where will this journey be kept?', simple: 'Pick a slot' },
  newSubtitle: { standard: 'Choose one of the {slotCount} save slots', simple: 'An empty slot is best' },
  slot: { standard: 'Slot {slot}', simple: 'Slot {slot}' },
  unnamed: { standard: 'Journey {slot}', simple: 'Journey {slot}' },
  empty: { standard: 'Empty slot', simple: 'Empty' },
  begin: { standard: 'Begin a new journey', simple: 'Start a new game' },
  copyName: { standard: '{name} II', simple: '{name} II' },
  enter: { standard: 'Enter the world', simple: 'Play' },
  rename: { standard: 'Rename', simple: 'Rename' },
  copy: { standard: 'Copy', simple: 'Copy' },
  copied: { standard: 'Copied to slot {slot}', simple: 'Copied to slot {slot}' },
  noRoom: { standard: 'No empty slot', simple: 'No empty slot' },
  remove: { standard: 'Delete', simple: 'Delete' },
  deleteTitle: { standard: 'Delete this journey?', simple: 'Delete this save?' },
  replaceTitle: { standard: 'Replace this journey?', simple: 'Replace this save?' },
  deleteNote: { standard: 'Your last {deletedLimit} deleted saves can be brought back from the Saves screen.', simple: 'You can bring it back from the Saves screen.' },
  holdDelete: { standard: 'Hold to delete', simple: 'Hold to delete' },
  holdReplace: { standard: 'Hold to replace', simple: 'Hold to replace' },
  keepIt: { standard: 'Keep it', simple: 'Keep it' },
  deleted: { standard: 'Deleted saves ({count})', simple: 'Deleted saves ({count})' },
  deletedTitle: { standard: 'Deleted journeys', simple: 'Deleted saves' },
  deletedHint: { standard: 'Only the last {deletedLimit} are kept. Restoring one needs an empty slot.', simple: 'Only the last {deletedLimit} are kept. You need an empty slot.' },
  deletedAgo: { standard: 'Deleted: {ago}', simple: 'Deleted: {ago}' },
  restore: { standard: 'Restore', simple: 'Bring back' },
};

export const OTHER_TAB_TEXT = {
  title: { standard: 'This save is open in another tab', simple: 'This save is open in another tab' },
  note: { standard: 'The game stopped here, so your newest progress stays safe.', simple: 'The game stopped here to keep your save safe.' },
  choice: { standard: 'Play here loads the newest save and stops the other tab.', simple: 'Play here stops the other tab.' },
  play: { standard: 'Play here', simple: 'Play here' },
  menu: { standard: 'Main menu', simple: 'Main menu' },
};

export const UPDATE_TEXT = {
  loading: {
    title: { standard: 'Getting the new update', simple: 'New update!' },
    note: { standard: 'There is a newer version of ZenZone. It is downloading now.', simple: 'The new version is downloading.' },
    choice: { standard: 'This only takes a moment. Your saves stay as they are.', simple: 'Please wait. Your saves are safe.' },
  },
  ready: {
    title: { standard: 'A new update is ready', simple: 'New update!' },
    note: { standard: 'Update to keep playing. The game restarts once.', simple: 'Update to keep playing.' },
    choice: { standard: 'Your saves stay as they are.', simple: 'Your saves are safe.' },
    now: { standard: 'Update now', simple: 'Update now' },
  },
  installing: {
    title: { standard: 'Updating', simple: 'Updating' },
    note: { standard: 'The game restarts in a moment.', simple: 'The game restarts soon.' },
    choice: { standard: 'Your saves stay as they are.', simple: 'Your saves are safe.' },
  },
  playing: { standard: 'A new update is ready. It installs when you go back to the main menu.', simple: 'New update! Go to the main menu to get it.' },
};

export const NAME_TEXT = {
  newTitle: { standard: 'Name your journey', simple: 'Name your game' },
  renameTitle: { standard: 'Rename this journey', simple: 'Change the name' },
  hint: { standard: 'Type a name, or let fate decide', simple: 'Type a name' },
  suggest: { standard: 'Let fate decide', simple: 'Pick one for me' },
  begin: { standard: 'Step through the portal', simple: 'Start' },
  keep: { standard: 'Keep this name', simple: 'OK' },
  cancel: { standard: 'Back', simple: 'Back' },
};

export const JOURNEY_TEXT = {
  place: { standard: 'Resting in', simple: 'Place' },
  bossRoom: { standard: 'Facing {bossName}', simple: 'Fighting {bossName}' },
  difficulty: { standard: 'World', simple: 'World' },
  playtime: { standard: 'Time played', simple: 'Time played' },
  lastPlayed: { standard: 'Last played', simple: 'Last played' },
  longAgo: { standard: 'Some time ago', simple: 'Some time ago' },
  level: { standard: 'Level {level} of {cap}', simple: 'Level {level} of {cap}' },
  toNext: { standard: '{progress} / {cost} exp to the next level', simple: '{progress} / {cost} exp' },
  atCap: { standard: 'At the level cap', simple: 'Highest level' },
  seals: { standard: '{bossName} defeated', simple: '{bossName} beaten' },
  deeds: { standard: 'Deeds', simple: 'What you did' },
  kills: { standard: 'Enemies defeated', simple: 'Enemies beaten' },
  legends: { standard: 'Legends defeated', simple: 'Legends beaten' },
  gates: { standard: 'Dungeons cleared', simple: 'Dungeons beaten' },
  camps: { standard: 'Camps cleared', simple: 'Camps beaten' },
  quests: { standard: 'Quests finished', simple: 'Quests done' },
  titles: { standard: 'Titles earned', simple: 'Titles' },
};

export const TIME_TEXT = {
  now: { standard: 'Just now', simple: 'Just now' },
  minutes: { standard: '{amount} min ago', simple: '{amount} min ago' },
  hours: { standard: '{amount} h ago', simple: '{amount} h ago' },
  yesterday: { standard: 'Yesterday', simple: 'Yesterday' },
  days: { standard: '{amount} days ago', simple: '{amount} days ago' },
};

export const JOURNEY_NAMES = [
  'The Last Lantern', 'Two Moons Rising', 'Ashes of Evermoor', 'A Borrowed World', 'The Quiet Blade', 'Beyond the Gate',
  'Summoned by Mistake', 'One More Sunrise', 'The Unfinished Map', 'Starfall Pact', 'Nobody’s Hero', 'The Ninth Door',
  'Reborn at Level One', 'Letters from Afar', 'The Long Way Home', 'Truck-kun’s Regret', 'Crown of Thistles', 'Moonreach or Bust',
  'The Second Life', 'Wick’s Best Friend', 'A Tale Half Told', 'Thunder Over Glass', 'The Wayward Star', 'Hold the Horizon',
];
