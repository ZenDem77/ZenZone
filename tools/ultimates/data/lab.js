export const LAB = {
  slot: 1,
  difficulty: 3,
  classes: {
    melee: ['knight', 'paladin'],
    ranged: ['windrunner', 'tempest'],
  },
  save: { version: 3, minorRank: 2, level: 90, levelProgress: 0, difficulty: 3, playtime: 0, bossesDefeated: [1, 2], inventory: {}, guide: { seen: [], skipped: true } },
  rehearsal: [0, 1.4, 4.2, 8.4, 9.97, 10.6, 13, 14.5, 15.05, 15.3, 15.6, 17, 18.7, 19.4, 20.5, 21.3, 21.6, 22.6],
  text: {
    ready: 'Pick a version. When the gold ring closes on you, press Space to parry, or don’t, to see the full hit. Your saves are never touched here.',
    warning: 'The 2-second warning: the room darkens and Zen stops attacking.',
    flat: 'Only One World. Press Space when the gold ring closes on you.',
    solid: 'Worldfall. Press Space when the gold ring closes on you.',
    hit: 'Full hit: {damage} damage, {share}% of your HP.',
    parry: 'Parried: you held the worlds apart. {damage} damage, {share}% of your HP, and Zen is stunned.',
    saved: ' It would have killed you, but above half HP it always leaves you at 1.',
  },
};
