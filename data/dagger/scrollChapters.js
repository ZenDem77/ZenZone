export const DAGGER_CHAPTERS = [
  {
    id: 'string',
    rank: 0,
    title: { standard: 'The String', simple: 'The String' },
    pages: [
      { scene: 'string', text: { standard: 'Four cuts around your target. You jump to it by yourself, and the last cut comes from behind.', simple: 'Attack four times. You jump to the enemy, and the last cut comes from behind.' } },
      { scene: 'stringDash', text: { standard: 'Wait longer than {restart}s and you start over. You can dash in between and go on where you stopped.', simple: 'Do not wait too long. You can dash in between and go on.' } },
    ],
    goal: { event: 'last', count: 1, text: { standard: 'Hit with the fourth cut', simple: 'Hit with cut four' } },
    yard: { attack: false },
  },
  {
    id: 'shadows',
    rank: 0,
    title: { standard: 'Shadows', simple: 'Shadows' },
    pages: [
      { scene: 'shadows', text: { standard: 'Cuts two, three and four leave a shadow where you stood. A moment later it repeats the cut for {shadowPct}% of its damage.', simple: 'Every cut after the first leaves a shadow. It makes the same cut again, a bit weaker.' } },
      { scene: 'shadowFill', secret: true, text: { standard: 'Each shadow that hits also fills your bar a little. So stay close and keep cutting: your shadows charge you while you dodge.', simple: 'Shadows that hit also fill your bar. Keep attacking, and they help you.' } },
    ],
    goal: { event: 'shadowLink', count: 1, text: { standard: 'Keep cutting, and find out what else your shadows do', simple: 'Keep attacking. What else do your shadows do?' } },
    yard: { attack: false },
  },
  {
    id: 'current',
    rank: 0,
    title: { standard: 'Current', simple: 'Current' },
    pages: [
      { scene: 'links', text: { standard: 'The three links at your feet are your bar, and the chain above your HP shows them too. The fourth cut fills it the most, then a perfect guard and what comes after it.', simple: 'You have three links. The chain above your HP shows them. Cut four fills it the most.' } },
      { scene: 'linksKept', text: { standard: 'You never lose it, not even when you are hit. Only strong attacks use it up.', simple: 'You keep it when you get hit. Only strong attacks use it.' } },
    ],
    goal: { event: 'full', count: 1, text: { standard: 'Fill all three links', simple: 'Fill all three links' } },
    yard: { attack: false },
  },
  {
    id: 'bolts',
    rank: 0,
    title: { standard: 'Spark, Surge, Black Bolt', simple: 'Spark, Surge, Black Bolt' },
    pages: [
      { scene: 'spark', bar: 'charge', text: { standard: 'Hold attack, then let go. With one full link it is a Spark: you flash through your target for {sparkCut%}.', simple: 'Hold attack, then let go. With one full link you flash through the enemy.' } },
      { scene: 'surge', bar: 'charge', text: { standard: 'With two links it is a Surge, three times through your target. It hits for {surgeCut%} in all.', simple: 'With two full links you flash through the enemy three times.' } },
      { scene: 'black', bar: 'charge', text: { standard: 'With all three links it is a Black Bolt, one strike for {blackCut%}. Nothing can hurt you until it lands.', simple: 'With three full links it is one huge strike. Nothing can hurt you until it lands.' } },
    ],
    goal: { event: 'black', count: 1, text: { standard: 'Hit with a Black Bolt', simple: 'Hit with a Black Bolt' } },
    yard: { attack: false, current: 1 },
    extra: { minor: 'Heavier Sky', text: { standard: 'Heavier Sky: Black Bolt now hits for {blackCut%}.', simple: 'Heavier Sky: Black Bolt hits harder now.' } },
  },
  {
    id: 'answers',
    rank: 0,
    title: { standard: 'Backstab and Reel In', simple: 'Backstab and Reel In' },
    pages: [
      { scene: 'backstab', bar: 'perfect', text: { standard: 'Press Space just before a gold attack lands, then attack twice. The first throws your chain, the second stabs from behind for {followPerfect%}.', simple: 'Press Space just before gold hits you, then attack twice. You stab the enemy from behind.' } },
      { scene: 'reel', bar: 'dodge', text: { standard: 'Dash just before a red attack lands, then attack twice. The chain pulls you back for {followPerfect%}.', simple: 'Dash just before red hits you, then attack twice. The chain pulls you back to the enemy.' } },
      { scene: 'followPlain', text: { standard: 'You have {followTime}s for each of the two. An early guard or a dodged normal attack works too, but then it only hits for {followPlain%}.', simple: 'It works after any dodge or guard. The last moment hits much harder.' } },
    ],
    goal: { event: 'perfectFollow', count: 1, text: { standard: 'Land one of them after a perfect guard or dodge', simple: 'Guard or dodge in the last moment, then attack twice' } },
    yard: { attack: { types: ['gold', 'red'], style: 'slash' } },
  },
  {
    id: 'double',
    rank: 1,
    title: { standard: 'Second Shadow', simple: 'Second Shadow' },
    pages: [
      { scene: 'double', text: { standard: 'A dodge or a guard leaves a double for {doubleTime}s. It fights on its own, and enemies attack it instead of you.', simple: 'Dodge or guard, and a double appears. Enemies attack it, not you.' } },
      { scene: 'doubleGone', text: { standard: 'When it vanishes, enemies near it are stunned for {doubleStun}s. The next one can come {doubleRest}s after the last.', simple: 'When it goes, enemies near it are stunned.' } },
      { scene: 'doubleBolt', text: { standard: 'Strike with Black Bolt while a double is there, and it strikes too, for {echoPct}% of yours. Other enemies in its way take less.', simple: 'Use Black Bolt while a double is there. It does a smaller one with you.' } },
      { scene: 'doubleBoss', secret: true, text: { standard: 'Everyone falls for it. Bosses do, and even Zen does. Send it before a hard attack, and hit him from the other side.', simple: 'Even bosses fall for it. Even Zen. Attack him from the other side.' } },
    ],
    goal: { event: 'fooled', count: 1, text: { standard: 'Have a double at your side in a boss fight', simple: 'Take your double into a boss fight' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' } },
    extra: { minor: 'Twins', text: { standard: 'Twins: now {doubles} doubles come at once.', simple: 'Twins: now two doubles come.' } },
  },
  {
    id: 'liveWire',
    rank: 1,
    title: { standard: 'Lightspeed', simple: 'Lightspeed' },
    pages: [
      { scene: 'wire', text: { standard: 'With no fight around, dash and keep holding for {wireHold}s. You call lightning down on yourself, and it stays: for {wireTime}s you run {wireBonus} px/s faster.', simple: 'No fight around? Dash and keep holding. Lightning strikes you, and you run very fast.' } },
      { scene: 'wirePast', text: { standard: 'You are too fast for eyes: enemies can’t see you, even while you stand still, and you run right through them. Only bosses and enemies sent after you still see you.', simple: 'Enemies can’t see you, and you run through them.' } },
      { scene: 'wirePast', text: { standard: 'When time runs out, you stay unseen for {wireFade}s more. Giving or taking a hit ends it at once. After it, dash needs its usual rest.', simple: 'You stay unseen for a moment after. A hit ends it. Then dash needs a short rest.' } },
    ],
    goal: { event: 'wireRun', count: 1, text: { standard: 'Call the lightning', simple: 'Call the lightning' } },
    yard: { attack: false },
  },
  {
    id: 'neverThere',
    rank: 1,
    title: { standard: 'Never There', simple: 'Never There' },
    pages: [
      { scene: 'never', text: { standard: 'You circle an enemy so fast that it loses you. From the second cut in a row on, white attacks miss, until {missTime}s after your last cut.', simple: 'Keep cutting. You are so fast that white attacks miss you.' } },
      { scene: 'neverRed', text: { standard: 'Red, gold and blue attacks still find you, so guard and dodge those. A boss falls for it at most every {missRest}s.', simple: 'Red, gold and blue still hit you. Dodge or guard those.' } },
    ],
    goal: { event: 'missed', count: 1, text: { standard: 'Make a white attack miss while you cut', simple: 'Make a white attack miss you' } },
    yard: { attack: { types: ['normal'], style: 'slash' } },
  },
  {
    id: 'shackle',
    rank: 2,
    title: { standard: 'Shackle', simple: 'Shackle' },
    pages: [
      { scene: 'shackle', text: { standard: 'Press E to chain your target for {chainTime}s. You reach it from farther away, your links fill faster, and every shadow strikes twice.', simple: 'Press E to chain an enemy. You hit it from far away and fill your bar faster.' } },
      { scene: 'slip', text: { standard: 'Press E while a red or gold attack is coming. Time stops, you slip behind the enemy and the chain hits for {slipCut%}. A double stays.', simple: 'Press E when red or gold is coming. Time stops, and you chain the enemy from behind with a stronger hit.' } },
      { scene: 'snap', text: { standard: 'Press E again to break the chain. You strike from behind for {snapCut%}.', simple: 'Press E again to break the chain and hit from behind.' } },
      { scene: 'snapLate', secret: true, text: { standard: 'Be patient. In the last {lateTime}s, when the chain hums, the same strike hits for {lateCut%}. That is twice as much.', simple: 'Wait until the chain hums, then press E. It hits twice as hard.' } },
    ],
    goal: { event: 'late', count: 1, text: { standard: 'Find the best moment to break the chain', simple: 'Find the best moment to break the chain' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' }, cooldown: 2 },
    extra: [
      { minor: 'No Slack', text: { standard: 'No Slack: the chain now holds {chainTime}s.', simple: 'No Slack: the chain holds longer now.' } },
      { minor: 'Clean Break', secret: true, text: { standard: 'Clean Break: the late strike now hits for {lateCut%}.', simple: 'Clean Break: the late strike hits even harder now.' } },
    ],
  },
  {
    id: 'longChain',
    rank: 2,
    title: { standard: 'Long Chain', simple: 'Long Chain' },
    pages: [
      { scene: 'carry', text: { standard: 'When the chained enemy dies, the chain takes the next one near it and starts again. With nobody near, it waits {chainWait}s.', simple: 'When the chained enemy dies, the chain takes the next one.' } },
    ],
    goal: { event: 'carried', count: 1, text: { standard: 'Let the chain take the next enemy', simple: 'Let the chain take the next enemy' } },
    yard: { attack: false, cooldown: 2 },
  },
  {
    id: 'nowhere',
    rank: 3,
    title: { standard: 'Nowhere to Run', simple: 'Nowhere to Run' },
    pages: [
      { scene: 'nowhere', text: { standard: 'Press Q. For {domainTime}s nobody near you can move or attack, and nothing can hurt you.', simple: 'Press Q. Nobody near you can move or attack for {domainTime}s. Nothing can hurt you.' } },
      { scene: 'domainCuts', text: { standard: 'You cannot walk or charge here. Every press of attack is a dash through your target, every E a chain around it, and everyone takes {domainBonusPct}% more damage.', simple: 'You cannot walk here. Attack dashes through the enemy, E chains it. Press them as fast as you can.', touch: { standard: 'You cannot walk or charge here. Every tap on attack is a dash through your target, every tap on the skill a chain around it, and everyone takes {domainBonusPct}% more damage.', simple: 'You cannot walk here. Attack dashes through the enemy, the skill chains it. Tap them as fast as you can.' } } },
      { scene: 'domainRow', text: { standard: 'Four presses in the right order make a row, and the last one is special. The marks above your target show where you are. A wrong press costs nothing.', simple: 'Four presses in the right order are a combo. Your combo list shows all three. A wrong one costs nothing.', touch: { standard: 'Four taps in the right order make a row, and the last one is special. The marks on your buttons show what can come next. A wrong tap costs nothing.', simple: 'Four taps in the right order are a combo. The marks on your buttons help you. A wrong one costs nothing.' } } },
    ],
    goal: { event: 'row', count: 1, text: { standard: 'Finish a row of four', simple: 'Finish a row of four' } },
    yard: { attack: false, ultimate: true, current: 1 },
  },
  {
    id: 'lastLink',
    rank: 3,
    title: { standard: 'Last Link', simple: 'Last Link' },
    pages: [
      { scene: 'lastLink', text: { standard: 'Inside Nowhere to Run, with all three links full, press Q again. Your shadows strike one after another, then you cut through for {lastCut%}, and the place breaks.', simple: 'When your bar is full, press Q again. Your shadows strike first, then you, and it is over.' } },
      { scene: 'lastLinkRows', secret: true, text: { standard: 'Every row you finish first makes it stronger: {lastCut%}, then {lastCut1%}, {lastCut2%}, {lastCut3%} and {lastCut4%} after four. So do not hurry.', simple: 'Every combo you finish first makes it stronger, up to four.' } },
    ],
    goal: { event: 'strongLink', count: 1, text: { standard: 'Find out what changes the power of Last Link', simple: 'Find out what changes the power of Last Link' } },
    yard: { attack: false, ultimate: true, current: 1 },
  },
  {
    id: 'order',
    rank: 3,
    title: { standard: 'The Whole Order', simple: 'The Whole Order' },
    pages: [
      { scene: 'order', text: { standard: 'Everything you have is one chain. Chain your target, answer its attacks, fill your links, then leave it nowhere to run.', simple: 'Chain the enemy, dodge and hit back, fill your bar, then press Q.' } },
      { scene: 'orderInside', secret: true, text: { standard: 'Throw a Black Bolt, then go in with an empty bar. The first row fills it again. Do as many rows as you can, then Last Link.', simple: 'First Black Bolt, then go in. Do as many combos as you can, then Last Link.' } },
    ],
    goal: { event: 'order', count: 1, text: { standard: 'Use everything you have in one Nowhere to Run', simple: 'Use everything you have in one Nowhere to Run' } },
    yard: { attack: { types: ['gold', 'red'], style: 'slash' }, ultimate: true, cooldown: 2, current: 1 },
  },
];

export const DAGGER_FLOW = { found: 1.5, fightEnds: 8, rows: 2 };

export const DAGGER_NOTES_TEXT = {
  name: { standard: 'The Loose Link', simple: 'The Loose Link' },
  practice: { standard: 'Training yard', simple: 'Practice' },
  fighting: { standard: 'Not while fighting', simple: 'Not while fighting' },
  leave: { standard: 'Esc: back to the link', simple: 'Esc: go back', touch: { standard: 'Pause button: back to the link', simple: 'Pause: go back' } },
};

export const DAGGER_TIMING_TEXT = {
  hit: { standard: 'Hit', simple: 'Hit' },
  dodge: { standard: 'Dash here', simple: 'Dash' },
  parry: { standard: 'Guard', simple: 'Guard' },
  perfect: { standard: 'Perfect', simple: 'Perfect' },
};
