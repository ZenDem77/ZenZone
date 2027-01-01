import { ARENA_TEXT } from '../arenaText.js';
import { YORI } from './fight.js';

const { moves, star } = YORI;
const { info: HEADINGS } = ARENA_TEXT;

export const YORI_INFO = [
  [
    { title: HEADINGS.stun, rows: [{ text: {
      standard: 'He carries {blades} blades. Parry or evade one on its way home and it breaks. With none left, he is stunned for {stun}s. Dealing a lot of damage breaks one too.',
      simple: 'Parry or evade his blades when they fly back. {blades} broken blades stun him for {stun}s.',
    } }] },
    { title: HEADINGS.attacks, rows: [
      { color: 'red', name: { standard: 'Red: blades flying out', simple: 'Red: blades flying out' }, text: { standard: 'Small and fast. Dash through them or step out of the way.', simple: 'Dash or step away.' } },
      { color: 'gold', name: { standard: 'Gold: blades coming home', simple: 'Gold: blades coming home' }, text: { standard: 'Large stars that follow the white thread back to him. Parry or evade them.', simple: 'Big stars on a white thread. Parry or evade.' } },
      { color: 'blue', name: { standard: 'Blue: Mending', simple: 'Blue: Mending' }, text: { standard: 'He kneels to win back a broken blade. Hit him until the marks under him are gone, and he loses one more instead.', simple: 'He repairs a blade. Hit him to stop it.' } },
    ] },
  ],
  [
    { title: HEADINGS.special, rows: [
      { name: moves.roads.name, text: { standard: 'He throws every blade he has left. They come home one after another, so answer each in turn.', simple: 'All his blades fly out and come back one by one. Stop each one.' } },
      { name: moves.wheel.name, text: { standard: 'His blades spin once around him when you stand close. Dash.', simple: 'His blades spin around him. Dash.' } },
      { name: moves.crossing.name, text: { standard: 'After his first ultimate, two blades come home from two sides, one shortly after the other.', simple: 'After his first ultimate: two blades from two sides.' } },
    ] },
    { title: HEADINGS.ultimate, rows: [
      { name: moves.star.name, text: { standard: 'At {first}% and {second}% HP he joins his blades into a giant shuriken. Your hits show “Immune!” until he throws it. Parry or evade it to send it back and stun him for {starStun}s.', simple: 'At {first}% and {second}% HP he throws a giant shuriken. Until then he is immune. Parry or evade it to stun him for {starStun}s.' } },
    ] },
  ],
];

export const YORI_INFO_VALUES = { first: star.at[0] * 100, second: star.at[1] * 100, starStun: star.stun };
