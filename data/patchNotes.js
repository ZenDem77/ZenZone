export const PATCH_NOTES = [
  { version: '1.1.0', sections: [
    { id: 'new', name: 'New Features', entries: [
      { class: 'dagger', text: 'A new special class: a hunter with two daggers on a chain. He stays on one enemy, cuts from every side and strikes from behind. Find him under Advanced in Class Select.', points: [
        'Reaches one enemy from far away.',
        'His heavy attack has no cooldown.',
        'From level 20, he leaves a double that enemies attack instead of him.',
        'From level 75, he can stop everyone nearby.',
        'The rest is for you to find out.',
      ] },
      { name: 'Moonglass', text: 'A still pool in the far northeast of Apex where you fight bosses for fun, as often as you like, with nothing to lose. Master Pash is the first boss waiting there. Earn three stars, beat your best time, and turn it into a Crescent, Half, Full or Golden Moon.' },
      { name: 'Character screen and Journal', text: 'Your hero now stands beside your stats, level, skills and class. The Journal holds your inventory, quests, companion, titles and memories.' },
      { name: 'Skills page', text: 'It explains every attack, skill and passive you have unlocked, with every number. Choose a violet word to open that move. A dot marks what an upgrade added or changed, and improved numbers are green.' },
      { name: 'Frame rate', text: 'Choose Auto, 30, 60, 120 or Unlimited in the settings. The game runs at the same speed at every rate. You can also show your FPS on the screen.' },
      { name: 'Rescue scenes', text: 'When something saves you from a deadly hit, the game stops for a short scene.' },
    ] },
    { id: 'classes', name: 'Classes', entries: [
      { class: 'katana', text: 'A longer combo, and a moon above your HP bar that grows as you gain moonlight.', points: [
        'Flicker deals half damage, unless you use it through a red or gold attack. Then it cuts twice for the full amount.',
        'A Moon Draw after the first extra Flicker gives one use back.',
        'The Moon Scroll shows the whole combo as a moving picture.',
      ], changes: [['Time to a full Moon Draw', '0.85s', '0.66s']] },
      { class: 'scythe', text: 'Combos in a row now pay off. Red and gold hits cost less blood, blue hits more.', points: [
        'New passive from level 50, Worse and Worse: each finished combo makes the last cut of the next one 10% stronger, up to 10 times. A red, gold or blue hit, or a dropped combo, ends it.',
        'A scythe above your HP bar fills with your spilled blood.',
        'Spilled blood fills up all the way at low HP, so Drain can always be charged.',
        'Agony Divine: red hits take no step of your combo, and gold hits only one.',
        'Every combo in the Bandage Notes has its own video.',
      ], changes: [['Blood lost to a red hit', 'Half', '1 step of 3'], ['Blood lost to a gold hit', 'All', '1 step of 3'], ['Blood lost to a blue hit', 'Half a step', '2 steps of 3'], ['Blood lost to a white hit', 'Half a step', 'None'], ['Red and gold stuns in Agony Divine', 'Full', 'Half as long'], ['Agony Divine cooldown', '20s', '24s']] },
    ] },
    { id: 'foes', name: 'Bosses and Enemies', entries: [
      { name: 'Fair aim', text: 'Red and gold attacks no longer turn after you once their warning shows. This counts for every enemy and boss.' },
      { name: 'Red lunges', text: 'They always rush through their whole marked lane. An enemy that misses you rests a little longer.' },
      { name: 'Zen on Apex', text: 'Zen has his own way of fighting now, with new attacks and a harder second half. His ultimate hits as hard as before.', changes: [['Damage of his attacks', '100%', '80%']] },
      { name: 'Dungeon bosses', text: 'They have 20% more HP, but a parry breaks them sooner.', changes: [['Break bar filled by a parry', '16%', '20%']] },
    ] },
    { id: 'items', name: 'Items', entries: [
      { name: 'Lucky Clover', text: 'The next Legend surely drops a Penta Crystal.' },
      { name: 'Meat Bait', text: 'Up to 5 Commons and Elites come to eat, and your first hit on each is a sneak attack.' },
      { name: 'Gate Keys', text: 'Open an extra dungeon of rank B, A or S on Apex, right where you want it.' },
      { name: 'Exp materials on Apex', text: 'Materials from Casual and Challenger are worth little on Apex. Those that still fit under the Challenger level cap are spent on levels before you travel.', changes: [['Worth on Apex', '100%', '2%']] },
    ] },
    { id: 'balance', name: 'Balance', entries: [
      { name: 'Faster leveling', text: 'Casual and Challenger give twice as much exp. On Apex, side quests and dungeons give 10% more and the main story 20% more.' },
      { name: 'Softer hits on Casual and Challenger', text: 'For Commons, Elites and Legends. Dungeon bosses and Zen stay the same.', changes: [['Red attacks', '150%', '100%'], ['Gold attacks of Legends', '300%', '200%']] },
      { name: 'Perfect dodges', text: 'A dodge only counts as perfect if the red or gold attack would really have hit you.' },
      { name: 'Dungeons', text: 'The way out opens only after the boss is beaten. On Apex, the higher ranks have one fixed level, and gates far below your level give more exp than before.', changes: [['Rank A level', '50 to 90', '75'], ['Rank S level', '75 to 100', '90'], ['Rank A opens at level', 'Any', '70'], ['Rank S opens at level', '70', '80'], ['Least exp from low gates', '20%', '50%']] },
      { name: 'All classes', changes: [['In combat after the last hit', '5s', '0.4s'], ['Penetration at level 75', '29.6%', '30%']] },
      { name: 'Guide cards', text: 'On Casual and Challenger, nothing can hurt you for 2s after a guide card opens in a fight.' },
    ] },
    { id: 'ui', name: 'UI and Controls', entries: [
      { name: 'One design for every screen', text: 'Class Select, saves, lessons and the glossary fit on one screen, on a computer and on a phone. The red X always closes a page, and the main button is always purple.' },
      { name: 'Class Select', text: 'Switch between Beginner and Advanced classes, and see all upgrades of a class before you choose it.' },
      { name: 'Slimmer HP bar', text: 'It sits lower, with your level beside it. Buff icons stand above it.' },
      { name: 'Smoother play', text: 'Big fights, the pause screen and older devices run faster.' },
    ] },
    { id: 'fixes', name: 'Bug Fixes', list: true, entries: [
      { text: 'The game no longer opens to an empty page after an update.' },
      { text: 'Leaving the game in a dungeon brings you back to the same room.' },
      { text: 'Damage numbers in 3D ultimates no longer slide under the bottom bar.' },
      { text: 'Long class descriptions fit their boxes.' },
      { text: 'Corrected texts about heavy attack levels, ultimate charging, the Swordsman’s Parry and Bloodthirst.' },
    ] },
  ] },
];
