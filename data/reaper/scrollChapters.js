const FULL = 0.18;

export const REAPER_CHAPTERS = [
  {
    id: 'swings',
    rank: 0,
    title: { standard: 'Swings', simple: 'Swings' },
    pages: [
      { scene: 'swings', text: { standard: 'Two swings, then a third that goes all the way around. Your scythe turns to your target by itself.', simple: 'Attack three times. The third swing hits all around you.' } },
      { scene: 'swingDash', text: { standard: 'Wait longer than {restart}s and you start over. Dash or block in between and you get {grace}s to go on.', simple: 'Do not wait too long. Dashing is fine, you can go on after it.' } },
    ],
    goal: { event: 'swings', count: 5, text: { standard: 'Land the third swing {count} times', simple: 'Hit with swing three, {count} times' } },
    yard: { attack: false },
  },
  {
    id: 'blood',
    rank: 0,
    title: { standard: 'Blood', simple: 'Blood' },
    pages: [
      { scene: 'bleed', bar: 'blood', text: { standard: 'The third swing costs {costPct}% of your HP. It is not gone: it stays on your bar as the dark part.', simple: 'Swing three takes a little HP. It stays as the dark part of your bar.' } },
      { scene: 'bloodMarks', bar: 'blood', text: { standard: 'The dark part fills in three steps, at {lowPct}%, {halfPct}% and {fullPct}% of your HP. Each one makes your heavy attack stronger. The scythe above your HP fills with it.', simple: 'It has three steps. Each step makes your heavy attack stronger. The scythe above your HP shows them.' } },
      { scene: 'bloodLost', bar: 'blood', text: { standard: 'A red or gold hit spills one step of it on the ground, a blue hit two. Normal hits spill nothing.', simple: 'Red and gold hits take one step. Blue hits take two. Normal hits take none.' } },
    ],
    goal: { event: 'fullBlood', count: 3, text: { standard: 'Fill the dark part {count} times', simple: 'Fill the dark part {count} times' } },
    yard: { attack: false },
  },
  {
    id: 'drink',
    rank: 0,
    title: { standard: 'Drink', simple: 'Drink' },
    pages: [
      { scene: 'drinkCharge', bar: 'charge', text: { standard: 'Hold attack, then let go. You vanish and cut your target from every side.', simple: 'Hold attack, then let go. You vanish and cut many times.' } },
      { scene: 'drinkHalf', text: { standard: 'The three steps give {lowHits}, {halfHits} and {fullHits} cuts, and each reaches farther. Hold for the last one: it hits by far the hardest.', simple: 'Fill it up and hold until the end. The biggest one hits by far the hardest.' } },
      { scene: 'drinkHeal', bar: 'blood', text: { standard: 'Drink gives back the HP it uses up. Hit a wounded enemy with it and you heal {healPct}% more.', simple: 'You get your HP back. Wounded enemies give you a bit more.' } },
    ],
    goal: { event: 'fullDrink', count: 3, text: { standard: 'Hit with a full Drink {count} times', simple: 'Hit with the biggest heavy attack {count} times' } },
    yard: { attack: false, blood: FULL },
    extra: { minor: 'Deeper', text: { standard: 'Deeper: a full Drink now cuts {fullHits} times.', simple: 'Deeper: your biggest heavy attack cuts more often.' } },
  },
  {
    id: 'hook',
    rank: 0,
    title: { standard: 'Hook', simple: 'Hook' },
    pages: [
      { scene: 'hook', bar: 'parry', text: { standard: 'Press Space just before a gold attack lands. You hook the attacker and swing them to your other side.', simple: 'Press Space just before gold hits you. You throw the enemy around you.' } },
      { scene: 'perfectHook', bar: 'perfect', text: { standard: 'In the last {perfectWindow}s it is a perfect hook. The enemy is then stunned for {perfectStun}s, not {hookStun}s.', simple: 'Press at the very last moment to stun the enemy for longer.' } },
    ],
    goal: { event: 'perfectHook', count: 3, text: { standard: 'Make {count} perfect hooks', simple: 'Make {count} perfect hooks' } },
    yard: { attack: { type: 'gold', style: 'slash' } },
  },
  {
    id: 'wound',
    rank: 1,
    title: { standard: 'Open Wound', simple: 'Open Wound' },
    pages: [
      { scene: 'wound', text: { standard: 'Two swings, then E twice. The second cut leaves an open wound. Each cut with E costs blood like the third swing.', simple: 'Attack twice, then press E twice. The enemy is now wounded.' } },
      { scene: 'woundAfter', text: { standard: 'For {woundTime}s everything you do to a wounded enemy hits {woundPct}% harder. Open the wound first, then do the rest.', simple: 'Wounded enemies take more damage from you. Always wound them first.' } },
    ],
    goal: { event: 'wound', count: 5, text: { standard: 'Finish this combo {count} times', simple: 'Do this combo {count} times' } },
    yard: { attack: false },
    extra: { minor: 'It Won’t Close', text: { standard: 'It Won’t Close: wounds now last {woundTime}s.', simple: 'It Won’t Close: wounds last longer now.' } },
  },
  {
    id: 'butchery',
    rank: 1,
    title: { standard: 'Butchery', simple: 'Butchery' },
    pages: [
      { scene: 'butchery', text: { standard: 'Three swings, then E three times. This is the hardest you can hit with a combo, and it costs the most blood.', simple: 'Attack three times, then press E three times. It hits very hard.' } },
      { scene: 'butcheryDash', text: { standard: 'If something is coming, dash in the middle and go on where you stopped. A cut that did not land yet is not lost, just press it again.', simple: 'You can dash in the middle, then go on.' } },
      { scene: 'hysterics', text: { standard: 'Every finished combo makes you {hastePct}% faster, up to {hasteMost} times. Leave one unfinished and it is gone.', simple: 'Finish your combos to get faster. If you stop in the middle, you lose it.' } },
      { scene: 'carve', text: { standard: 'Press E after one swing for a quick cut, and go on with the second swing. After a wound you start at the second swing too.', simple: 'Attack once, press E, then keep going. After a wound you need one swing less.' } },
      { scene: 'tired', text: { standard: 'Swinging on and on without E tires you: your swings hit {tiredPct}% weaker until you finish a combo. E alone is just a weak leap.', simple: 'Do not only click, and do not only press E. Mix them to hit hard.' } },
    ],
    goal: { event: 'butchery', count: 5, text: { standard: 'Finish this combo {count} times', simple: 'Do this combo {count} times' } },
    yard: { attack: false },
    extra: [
      { minor: 'Louder', text: { standard: 'Louder: each finished combo now gives {hastePct}%.', simple: 'Louder: finished combos make you faster than before.' } },
      { minor: 'Seconds', text: { standard: 'Seconds: the last cut now hits for {lastCut%}.', simple: 'Seconds: the last cut hits harder now.' } },
    ],
  },
  {
    id: 'payback',
    rank: 1,
    title: { standard: 'Payback', simple: 'Payback' },
    pages: [
      { scene: 'paybackDodge', text: { standard: 'After a perfect dodge you need no swings. Press E twice within {grace}s and the wound is open.', simple: 'Dodge just in time, then press E twice. You do not have to attack first.' } },
      { scene: 'paybackHook', text: { standard: 'A hook opens the same door.', simple: 'It also works after a hook.' } },
      { scene: 'counterStep', text: { standard: 'In the middle of a combo, a perfect dodge or a hook counts as a step. You need one E less.', simple: 'Dodge or hook in the middle of a combo, and you press E one time less.', touch: { standard: 'In the middle of a combo, a perfect dodge or a hook counts as a step. You need one press of the skill button less.', simple: 'Dodge or hook in the middle of a combo, and you press the skill button one time less.' } } },
      { scene: 'comboSlip', text: { standard: 'A red hit costs you one step of your combo, a gold hit two. Go on from there.', simple: 'Red hits take one step from your combo. Gold hits take two.' } },
    ],
    goal: { event: 'payback', count: 3, text: { standard: 'Wound an enemy {count} times right after a dodge or a hook', simple: 'Dodge or hook, then press E twice, {count} times' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' } },
  },
  {
    id: 'floor',
    rank: 1,
    title: { standard: 'The Floor', simple: 'The Floor' },
    pages: [
      { scene: 'floor', bar: 'blood', text: { standard: 'Your own attacks never take you below {floorPct}% HP. Down there they take blood from the enemy instead, but only half as much.', simple: 'Your attacks cannot kill you. At low HP they take blood from the enemy.' } },
      { scene: 'floorDrink', bar: 'blood', text: { standard: 'So keep cutting when you are low, then Drink. That is how you climb back up.', simple: 'Low on HP? Keep attacking, then use your heavy attack to heal.' } },
    ],
    goal: { event: 'climb', count: 2, text: { standard: 'Fall to the floor, then hit with Drink, {count} times', simple: 'Hit with your heavy attack at low HP, {count} times' } },
    yard: { attack: false, hp: 0.33 },
  },
  {
    id: 'encore',
    rank: 2,
    title: { standard: 'Encore', simple: 'Encore' },
    pages: [
      { scene: 'burst', text: { standard: 'A full Drink now ends in a burst for {burst%} on everyone near.', simple: 'Your biggest heavy attack now ends with an explosion.' } },
      { scene: 'encore', text: { standard: 'Finish a combo, then hit with a full Drink. Now press E three times within {encoreTime}s: the whole Butchery, without the swings.', simple: 'Do a combo, then your biggest heavy attack. Then just press E three times.' } },
      { scene: 'worse', text: { standard: 'Do not stop there. Each finished combo makes the last cut of the next one {streakPct}% stronger, up to {streakMost} times.', simple: 'Keep going! Every combo in a row makes the last cut of the next one stronger.' } },
      { scene: 'worseLost', text: { standard: 'A red, gold or blue hit takes the whole streak. So does a dropped combo, or {streakTime}s without finishing one.', simple: 'Red, gold and blue hits end it. So does stopping in the middle, or waiting too long.' } },
    ],
    goal: { event: 'encore', count: 3, text: { standard: 'Finish Butchery {count} times right after a full Drink', simple: 'Heavy attack, then E three times. Do it {count} times.' } },
    yard: { attack: false, blood: FULL },
  },
  {
    id: 'dread',
    rank: 2,
    title: { standard: 'Dread', simple: 'Dread' },
    pages: [
      { scene: 'dread', text: { standard: 'They have heard of you. Enemies tremble and back away, and none of them attacks first.', simple: 'Enemies are afraid of you. They do not attack first.' } },
      { scene: 'dreadHit', text: { standard: 'Only the ones you hit fight back. Bosses and some quest enemies are never afraid.', simple: 'Only enemies you hit fight back. Bosses are not afraid.' } },
    ],
    goal: { event: 'dread', count: 5, text: { standard: 'Hit {count} trembling enemies', simple: 'Hit {count} scared enemies' } },
    yard: { attack: false },
  },
  {
    id: 'agony',
    rank: 3,
    title: { standard: 'Agony Divine', simple: 'Agony Divine' },
    pages: [
      { scene: 'agony', text: { standard: 'Press Q and turn the scythe on yourself. For {agonyTime}s you take {agonyReductionPct}% less damage and deal {agonyDamagePct}% more.', simple: 'Press Q. For a while you are very hard to kill and hit harder.' } },
      { scene: 'agonyWild', bar: 'blood', text: { standard: 'Every attack reaches farther, and you bleed the whole time. The dark part fills by itself, so Drink often.', simple: 'You reach farther and the dark part fills by itself. Use your heavy attack often.' } },
      { scene: 'agonyHits', text: { standard: 'Hits barely stop you. Stuns are {agonyStunPct}% shorter, a red hit takes no step of your combo and a gold hit only one.', simple: 'Stuns are shorter. Red hits do not break your combo, gold hits take one step.' } },
    ],
    goal: { event: 'agonyCombo', count: 6, text: { standard: 'Finish {count} combos during Agony Divine', simple: 'Finish {count} combos after pressing Q' } },
    yard: { attack: false, ultimate: true },
  },
  {
    id: 'loop',
    rank: 3,
    title: { standard: 'Again', simple: 'Again' },
    pages: [
      { scene: 'loop', text: { standard: 'Dodge, wound, butcher. Every step opens the next one.', simple: 'Dodge, then wound them, then do the big combo.' } },
      { scene: 'loopDrink', text: { standard: 'Then Drink, and butcher again. It never has to stop.', simple: 'Then use your heavy attack and do the big combo again.' } },
    ],
    goal: { event: 'loop', count: 1, text: { standard: 'Wound, Butchery and a full Drink in one fight, without a red or gold hit', simple: 'Do all three combos in one fight. Do not get hit by red or gold.' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' } },
  },
];

export const REAPER_FLOW = { found: 1.5, fightEnds: 6, payback: 3, encore: 5, low: 8, agony: 12 };

export const REAPER_NOTES_TEXT = {
  name: { standard: 'Bandage Notes', simple: 'Bandage Notes' },
  practice: { standard: 'Training yard', simple: 'Practice' },
  fighting: { standard: 'Not while fighting', simple: 'Not while fighting' },
  leave: { standard: 'Esc: back to the notes', simple: 'Esc: go back', touch: { standard: 'Pause button: back to the notes', simple: 'Pause: go back' } },
};

export const REAPER_TIMING_TEXT = {
  hit: { standard: 'Hit', simple: 'Hit' },
  dodge: { standard: 'Dash here', simple: 'Dash' },
  parry: { standard: 'Hook', simple: 'Hook' },
  perfect: { standard: 'Perfect', simple: 'Perfect' },
};
