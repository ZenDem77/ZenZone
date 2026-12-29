const both = (standard, simple) => ({ standard, simple });
const same = (text) => both(text, text);

export const ARENA_TEXT = {
  name: same('Moonglass'),
  look: both('{talkKey}: Look into the water', '{talkKey}: Look in'),
  empty: same('The water shows nothing yet.'),
  level: both('Recommended: level {level}', 'Good at level {level}'),
  fight: same('Fight'),
  close: same('Close'),
  bestTime: both('Best time: {time}', 'Best time: {time}'),
  bestStun: both('Most damage in one stun: {damage}', 'Best stun: {damage}'),
  noRecord: both('Not beaten yet', 'Not beaten yet'),
  won: both('{boss} has fallen', '{boss} is down'),
  fell: both('You sink back to the surface', 'You lost, but lose nothing'),
  wonLine: both('The water grows still.', 'Well done.'),
  fellLine: both('Nothing is lost here. Try as often as you like.', 'Try again as often as you like.'),
  time: same('Time: {time}'),
  newBest: both('Time: {time} · New best', 'Time: {time} · New best'),
  newStar: both('new', 'new'),
  again: same('Again'),
  other: both('Other boss', 'Other boss'),
  leave: same('Leave'),
  leaveWater: both('Leave the water', 'Leave'),
  stunHits: both('{hits} hits', '{hits} hits'),
  stunBest: both('Best: {damage}', 'Best: {damage}'),
  stunNewBest: both('New best', 'New best'),
  firstVisit: both('Nothing is lost here. Fall as often as you like.', 'You lose nothing here. Just have fun.'),
};
