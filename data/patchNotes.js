export const PATCH_NOTES = [
  { version: '1.1.1', sections: [
    { id: 'classes', name: 'Classes', entries: [
      { class: 'dagger', text: 'His ultimate is ready sooner. The cooldown still starts when Nowhere to Run ends.', changes: [['Cooldown of Nowhere to Run', '30s', '24s']] },
    ] },
    { id: 'foes', name: 'Bosses and Enemies', entries: [
      { boss: 'yori', name: 'Yori, The Homeward Blade', text: 'The second boss of Moonglass, level 80. Everything he throws comes back to him. He has his own place, three stars to earn, and 1 Totem for all three.' },
      { name: 'Boss icons', text: 'Every boss now has an icon of their own. You will see it here whenever something about them changes.', gallery: ['matt', 'qyrie', 'terence', 'frank', 'pash', 'yori', 'zen', 'kiyo'] },
    ] },
    { id: 'balance', name: 'Balance', entries: [
      { name: 'Faster levels', text: 'Every level up to 75 needs half as much exp. If your saved progress is more than a level now needs, you get the rest back as materials.', changes: [['Exp needed at level 20', '491', '246'], ['Exp needed at level 50', '1,617', '809'], ['Exp needed at level 75', '2,739', '1,370']] },
    ] },
    { id: 'ui', name: 'UI and Controls', entries: [
      { name: 'Info on Moonglass bosses', text: 'A new Info button explains how to stun a boss and answer his attacks. You find it under his name and in the pause menu of the fight.' },
    ] },
  ] },
  { version: '1.1.0', sections: [
    { id: 'new', name: 'New Features', entries: [
      { name: 'Moon ranks in Moonglass', text: 'Your best time against a boss now earns a Crescent, Half, Full or Golden Moon. The boss, pause, win and fall screens have a new look, and a timer shows the moon you can still reach.' },
      { name: 'Skills page', text: 'It now explains every attack, skill and passive you have unlocked, with every number. Choose a violet word to open that move. A dot marks what an upgrade added or changed, and improved numbers are green.' },
      { name: 'Frame rate', text: 'Choose Auto, 30, 60, 120 or Unlimited in the settings. The game runs at the same speed at every rate. You can also show your FPS on the screen.' },
      { name: 'Rescue scenes', text: 'When something saves you from a deadly hit, the game stops for a short scene.' },
    ] },
    { id: 'classes', name: 'Classes', entries: [
      { class: 'dagger', tag: 'New Class', text: 'A special class: a hunter with two daggers on a chain. He stays on one enemy, cuts from every side and strikes from behind. Find him under Advanced in Class Select.', points: [
        'Reaches one enemy from far away.',
        'His heavy attack has no cooldown.',
        'From level 20, he leaves a double that enemies attack instead of him.',
        'From level 75, he can stop everyone nearby.',
        'The rest is for you to find out.',
      ] },
      { class: 'katana', text: 'A moon above your HP bar now grows as you gain moonlight.' },
      { class: 'scythe', text: 'Combos in a row now pay off. Red and gold hits cost less blood, blue hits more.', points: [
        'New passive from level 50, Worse and Worse: each finished combo makes the last cut of the next one 10% stronger, up to 10 times. A red, gold or blue hit, or a dropped combo, ends it.',
        'A scythe above your HP bar fills with your spilled blood.',
        'Spilled blood fills up all the way at low HP, so Drain can always be charged.',
        'Agony Divine: red hits take no step of your combo, and gold hits only one.',
      ], changes: [['Blood lost to a red hit', 'Half', '1 step of 3'], ['Blood lost to a gold hit', 'All', '1 step of 3'], ['Blood lost to a blue hit', 'Half a step', '2 steps of 3'], ['Blood lost to a white hit', 'Half a step', 'None'], ['Red and gold stuns in Agony Divine', 'Full', 'Half as long'], ['Agony Divine cooldown', '20s', '24s']] },
    ] },
    { id: 'foes', name: 'Bosses and Enemies', entries: [
      { name: 'Fair aim', text: 'Red and gold attacks no longer turn after you once their warning shows. This counts for every enemy and boss.' },
      { name: 'Red lunges', text: 'They always rush through their whole marked lane. An enemy that misses you rests a little longer.' },
      { boss: 'zen', name: 'Zen on Apex', text: 'Zen has his own way of fighting now, with new attacks and a harder second half. His ultimate hits as hard as before.', changes: [['Damage of his attacks', '100%', '80%']] },
    ] },
    { id: 'items', name: 'Items', entries: [
      { name: 'Exp materials on Apex', text: 'Materials from Casual and Challenger are worth little on Apex. Those that still fit under the Challenger level cap are spent on levels before you travel.', changes: [['Worth on Apex', '100%', '2%']] },
    ] },
    { id: 'balance', name: 'Balance', entries: [
      { name: 'Softer hits on Casual and Challenger', text: 'For Commons, Elites and Legends. Dungeon bosses and Zen stay the same.', changes: [['Red attacks', '150%', '100%'], ['Gold attacks of Legends', '300%', '200%']] },
      { name: 'Perfect dodges', text: 'A dodge only counts as perfect if the red or gold attack would really have hit you.' },
      { name: 'Dungeons', text: 'On Apex, the higher ranks have one fixed level, and gates far below your level give more exp than before.', changes: [['Rank A level', '50 to 90', '75'], ['Rank S level', '75 to 100', '90'], ['Rank A opens at level', 'Any', '70'], ['Rank S opens at level', '70', '80'], ['Least exp from low gates', '20%', '50%']] },
      { name: 'All classes', changes: [['In combat after the last hit', '1s', '0.4s'], ['Penetration at level 75', '29.6%', '30%']] },
      { name: 'Guide cards', text: 'On Casual and Challenger, nothing can hurt you for 2s after a guide card opens in a fight.' },
    ] },
    { id: 'ui', name: 'UI and Controls', entries: [
      { name: 'Story scenes', text: 'Most scenes of the main story can’t be skipped the first time anymore. You can still skip them when you watch them again from the Memories page.' },
      { name: 'Buff icons', text: 'They now stand above the bar of the Ronin, Reaper and Assassin, so nothing covers them.' },
      { name: 'Smoother play', text: 'Big fights, the pause screen and older devices run faster.' },
    ] },
    { id: 'fixes', name: 'Bug Fixes', list: true, entries: [
      { text: 'Damage numbers in 3D ultimates no longer slide under the bottom bar.' },
      { text: 'Pausing a story memory now says it is paused and how to go on, instead of showing a dark screen.' },
      { text: 'The evening around the fire near Zen’s Threshold now says to talk to everyone, marks who is left, never repeats someone while another waits beside you, and ends after the last talk.' },
      { text: 'Long class descriptions fit their boxes.' },
      { text: 'Corrected texts about heavy attack levels, ultimate charging, the Swordsman’s Parry and Bloodthirst.' },
    ] },
  ] },
];
