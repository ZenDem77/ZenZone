import { ARENA_TEXT } from '../arenaText.js';
import { PASH } from './fight.js';

const { breath, moves } = PASH;
const { info: HEADINGS } = ARENA_TEXT;

export const PASH_INFO = [
  [
    { title: HEADINGS.stun, rows: [{ text: {
      standard: 'Fill the bar under his HP. Parrying or evading his gold attacks fills it fastest, and every hit helps a little. When it is full, he is stunned for {stun}s.',
      simple: 'Parry or evade his gold attacks to fill the bar under his HP. A full bar stuns him for {stun}s.',
    } }] },
    { title: HEADINGS.attacks, rows: [
      { color: 'red', name: { standard: 'Red: closed fists', simple: 'Red: closed fists' }, text: { standard: 'Dash through them or step out of the way.', simple: 'Dash or step away.' } },
      { color: 'gold', name: { standard: 'Gold: open palms', simple: 'Gold: open palms' }, text: { standard: 'Parry or evade them. A parry sends the big ones back at him.', simple: 'Parry or evade. A parry sends the big ones back.' } },
      { color: 'blue', name: { standard: 'Blue: Deep Breath', simple: 'Blue: Deep Breath' }, text: { standard: 'He breathes in and pulls you close. Hit him {marks} times within {breath}s. A heavy attack or class skill counts as {strong} hits. If he finishes, it hurts badly.', simple: 'Hit him {marks} times in {breath}s. A heavy attack or skill counts as {strong}.' } },
    ] },
  ],
  [
    { title: HEADINGS.special, rows: [
      { name: moves.storm.name, text: { standard: 'A storm of fists in one lane that slowly follows you. Walk around him to stay out of it, and be ready for a gold fist at the end.', simple: 'A storm of fists. Walk around him. A gold fist ends it.' } },
      { name: moves.returning.name, text: { standard: 'It flies past you, turns and comes from behind. Parry or evade it then.', simple: 'It comes back from behind. Parry or evade it then.' } },
      { name: moves.twins.name, text: { standard: 'Two gold fists, one shortly after the other. Answer both.', simple: 'Two gold fists. Stop both.' } },
      { name: moves.door.name, text: { standard: 'A blast all around him when you stand close. Dash.', simple: 'A blast around him. Dash.' } },
    ] },
    { title: HEADINGS.late, rows: [
      { name: moves.rising.name, text: { standard: 'From half HP, a dark ring shows where a fist will break through the floor. Leave it in time.', simple: 'From half HP: leave the dark ring on the floor.' } },
    ] },
  ],
];

export const PASH_INFO_VALUES = { marks: breath.marks, breath: breath.windup, strong: breath.worth.heavy };
