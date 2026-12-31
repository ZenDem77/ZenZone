const same = (text) => ({ standard: text, simple: text });
const both = (standard, simple) => ({ standard, simple });

export const PAGE_NOTES = [
  { friend: 'matt', text: same('Rope. Lamps. Food. More food.') },
  { friend: 'qyrie', text: both('Who wrote “sleep” on this list? We sleep when we’re home.', 'Who wrote “sleep”? We sleep at home!') },
  { friend: 'terence', text: same('Five cups. Five blankets. I counted twice.') },
  { friend: 'frank', text: same('Whoever makes him laugh gets the last dumpling.'), reply: same('I laugh.'), chorus: same('No you don’t.') },
];

export const STORY_TALKS = {
  pages: {
    offer: [{ who: 'ysolde', text: both('Someone tore four pages out of my oldest book, and the Elites carry them like charms. I’d like to know what was worth stealing.', 'Elites have four pages from my old book. Please bring them back!') }],
    done: [
      { who: 'ysolde', text: both('I expected a prophecy. It’s a packing list.', 'It is only a packing list.') },
      { who: 'ysolde', face: 'wary', hero: 'away', text: both('Matt. Qyrie. Terence. Frank. And a fifth name, scratched out so hard it tore the paper.', 'Matt, Qyrie, Terence, Frank. The fifth name is scratched out.') },
      { who: 'ysolde', text: both('They packed five cups. … Hroald’s people sheltered them that night. Ask in Frosthollow.', 'They had five cups. Ask Hroald in Frosthollow.') },
    ],
  },
  witness: {
    offer: [{ who: 'hroald', face: 'wary', text: both('Ebba goes out every year with flowers. She won’t say who for. This year she hasn’t come back.', 'Ebba took flowers out and did not come back. Please find her!') }],
    walk: [
      { who: 'ebba', text: both('Slowly, dear. The snow isn’t going anywhere, and neither am I.', 'Slowly, please. I am old.') },
      { who: 'ebba', text: both('I was nine. They gave me a dumpling. The quiet one gave me his, too.', 'I was nine. They gave me dumplings. They were kind.') },
      { who: 'ebba', text: both('They kept shouting a word at him. “Batak!” I never learned what it meant. They always smiled when they said it.', 'They called him “Batak!” I don’t know that word. They smiled when they said it.') },
    ],
    place: [
      { who: 'ebba', face: 'closed', act: 'flowers', text: same('There.') },
      { who: 'ebba', face: 'calm', text: both('You’re counting. Yes. There were five.', 'Yes. There were five friends.') },
      { who: 'ebba', face: 'calm', hush: true, companion: 'sad', text: both('Flowers are for the dead, dear. One of them is still alive.', 'One of them is still alive.') },
      { who: 'ebba', face: 'wary', hero: 'away', companion: 'sad', text: both('I saw him in the morning. I waved. He looked at me as if waving was something he used to know.', 'I waved to him. He did not wave back.') },
    ],
    done: [{ who: 'hroald', face: 'calm', text: both('Fifty winters she’s carried that. … There was a key. It went south to the desert. Zahra would know.', 'There was a key. Ask Zahra in Sandrest.') }],
  },
  keybearer: {
    offer: [
      { who: 'zahra', text: both('We threw that key into the dunes. Something swallowed it, and grew, and now it walks.', 'A monster ate the key. Now it is big. Beat it!') },
      { who: 'zahra', face: 'calm', text: both('You aren’t the first to ask. A quiet man came every year. “Have you found it?” Always politely.', 'A quiet man asked for it every year.') },
      { who: 'zahra', face: 'wary', hero: 'away', companion: 'sad', text: both('Then one year he came and didn’t ask. He only looked at the dunes. … He never came again.', 'One year he stopped asking. He never came back.') },
    ],
    done: [
      { who: 'zahra', face: 'calm', text: both('Still warm. After all this time.', 'The key is still warm.') },
      { who: 'zahra', face: 'wary', text: both('I used to think he wanted to open that door. Now I think he wanted to be sure nobody could.', 'I think he wanted the door to stay closed.') },
    ],
  },
  campfires: {
    offer: [{ who: 'ysolde', text: both('The key is warm, but it won’t turn. Maybe it wants to know who’s asking. They camped four nights on the way. Start there.', 'The key will not turn yet. Find their four campfires.') }],
    done: [{ who: 'ysolde', face: 'calm', text: both('You’ve met them, then. … Look. The key is turning by itself.', 'You know them now. Look! The key is turning.') }],
  },
  echoes: {
    offer: [{ who: 'ysolde', face: 'wary', text: both('The first gate is open again, near our walls. Four echoes wait in it. Matt. Qyrie. Terence. Frank. Let them rest.', 'The first gate is open! Four echoes are inside. Please help them rest.') },
      { who: 'ysolde', face: 'wary', text: both('Don’t hurry. Everyone who came back from it was level {storyGateLevel} or higher.', 'It is hard. Be level {storyGateLevel} or higher first.') }],
    early: [{ who: 'ysolde', face: 'calm', text: both('They’re quiet now, all four. … But the fifth name still won’t show. There’s more to that night.', 'The four can rest now. But I still can’t read the last name.') }],
    done: [
      { who: 'ysolde', face: 'calm', text: both('The ink came back. The fifth name is {bossName}.', 'I can read the last name. It is {bossName}.') },
      { who: 'ysolde', face: 'wary', companion: 'sad', text: both('Look at the strokes. Nobody crossed him out. He did it himself.', 'He crossed out his own name.') },
      { who: 'ysolde', face: 'closed', hero: 'away', hush: true, text: both('All this time I wrote him down as the monster at the end of the book.', 'I thought he was the monster.') },
    ],
  },
  book: [{ who: 'ysolde', face: 'calm', text: both('The page is warm. … Put your hand on it.', 'The page is warm. Touch it.') }],
};

export const EBBA_AFTER = both('Four flowers this year. And a dumpling, in case he visits.', 'Four flowers, and one dumpling for him.');
export const ZAHRA_AFTER = both('I buried the key again. Properly, this time. With a little song.', 'I buried the key. It can rest now.');
export const TOBIN_COAT = both('You were asleep outside the gate this morning. Someone had put a coat over you. Tall fellow. Didn’t leave a name.', 'Someone carried you here. He was tall. He did not say his name.');

export const MATT_LAST_WORD = [{ text: same('…Batak.') }];

export const FIRE_LINES = {
  matt: { go: both('First one there eats first! Go!', 'First one there eats first! Go!'), bag: both('You ran back for my bag? … Batak!', 'You got my bag? … Batak!') },
  qyrie: { again: same('It’s three in the morning. Again?'), sleep: same('Go to sleep, batak.'), more: same('…One more. Then sleep.') },
  terence: { counts: [same('One.'), same('Two.'), same('Three.'), same('Four.')], five: both('Five. … Good. Now I can sleep.', 'Five. Good. Now I can sleep.') },
  frank: { run: same('One more run! I almost had it!'), plan: same('…Was that the plan?'), snow: same('Shh. Look. Snow.') },
};

export const ECHO_LINES = {
  matt: { ask: same('Did I go first?'), rest: same('…Good.') },
  qyrie: { ask: same('Is it morning yet?') },
  terence: { ask: same('One. Two. Three. Four. … Where’s five?') },
  frank: { ask: same('Did he get out?'), rest: same('Hah. …Batak.') },
};

export const DOOR_LINES = {
  arrive: [
    { who: 'terence', text: same('It only opens for one.') },
    { who: 'frank', text: same('Easy, then. Him.') },
    { who: 'zen', text: same('There are five of us.') },
    { who: 'terence', text: same('Count again when you’re outside.') },
  ],
  first: { who: 'matt', text: same('I always go first. Not today.') },
  snow: { who: 'frank', text: same('Look. Snow.') },
  home: { who: 'qyrie', text: same('Go home.') },
  one: { who: 'zen', text: same('…One.') },
};

export const NIGHT_LINES = {
  hroald: { face: 'talk', text: both('I had a speech. It was long. … Come back and I’ll give it to you.', 'Come back, and I will tell you a story.') },
  zahra: { face: 'calm', text: both('If he asks about the key, tell him we found it. Tell him he can stop looking.', 'Tell him we found the key.') },
  ysolde: { face: 'calm', text: both('I left the last page empty. Bring me something kinder to write.', 'Bring me a happy ending to write.') },
  wick: { face: 'happy', text: both('I looked it up! “Batak”! It means you never, ever stop. That’s you!', 'I know what “Batak” means! It means you never stop. That’s you!') },
  sunniva: { face: 'talk', text: both('I packed soup. Two bowls. Don’t argue.', 'I made two bowls of soup.') },
  tobin: { face: 'talk', text: both('If you see that tall fellow, give him his coat back. He must be cold.', 'Give the tall man his coat back. He must be cold.') },
  ebba: { face: 'closed', text: both('I picked five this year. This one isn’t for a grave. Give it to him, dear.', 'This flower is for him. He is alive.') },
};

export const STORY_PROMPTS = {
  skip: same('Enter: Skip'),
  next: same('{talkKey}: Next'),
  sit: both('{talkKey}: Sit by the old fire', '{talkKey}: Sit down'),
  join: both('{talkKey}: Join them at the fire', '{talkKey}: Sit with friends'),
  talk: same('{talkKey}: Talk'),
  everyone: both('Talk to everyone around the fire ({count} of {max})', 'Talk to everyone ({count} of {max})'),
  leave: both('{talkKey}: Leave it with them', '{talkKey}: Leave it with them'),
  putDown: both('{talkKey}: Put it down', '{talkKey}: Put it down'),
  race: both('Run to the big tree', 'Run to the big tree!'),
  bag: both('Matt dropped the bag', 'Get Matt’s bag'),
  practice: both('SPACE when the ring closes', 'Press SPACE when the ring is small'),
  lights: both('Bring the four lights to the fire', 'Bring the four lights to the fire'),
  seat: same('{talkKey}: Sit down'),
  dodge: both('Stay out of the circles', 'Stay out of the circles!'),
  walk: { ...both('D: Walk', 'D: Walk'), touch: both('Slide your left thumb to walk', 'Slide your left thumb to walk') },
};

export const STORY_POINTERS = {
  book: both('Something in Ysolde’s book is waiting. Speak to her in Evermoor.', 'Next: talk to Ysolde in Evermoor.'),
  night: both('People are waiting for you at a fire, close to {bossName}’s Threshold.', 'Friends wait at a fire near {bossName}’s door.'),
  last: both('You know now. Go to him.', 'You know now. Go to {bossName}.'),
};

export const STORY_SPOTS = {
  fires: {
    matt: both('Matt’s old campfire', 'Matt’s old fire'),
    qyrie: both('Qyrie’s old campfire', 'Qyrie’s old fire'),
    terence: both('Terence’s old campfire', 'Terence’s old fire'),
    frank: both('Frank’s old campfire', 'Frank’s old fire'),
  },
  night: both('A fire with friends', 'A fire with friends'),
};

export const MEMORIES_TEXT = {
  paused: same('Paused'),
  pausedNote: { ...both('Esc: Go on', 'Esc: Go on'), touch: both('Tap to go on', 'Tap to go on') },
  subtitle: same('{count} of {max}'),
  play: both('Live it again', 'See it again'),
  read: both('Read the list', 'Read it'),
  close: both('Put the list away', 'Close it'),
  busy: both('Not while fighting or inside a gate', 'Not now'),
  unseen: both('This page is still blank.', 'Empty page'),
  names: {
    list: both('The Packing List', 'The Packing List'),
    matt: both('Matt’s Campfire', 'Matt’s Fire'),
    qyrie: both('Qyrie’s Campfire', 'Qyrie’s Fire'),
    terence: both('Terence’s Campfire', 'Terence’s Fire'),
    frank: both('Frank’s Campfire', 'Frank’s Fire'),
    door: same('The Door'),
    ending: same('Two Walked Out'),
  },
};
