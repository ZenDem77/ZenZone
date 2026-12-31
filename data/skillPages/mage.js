import { CONFIG } from '../config.js';
import { ELEMENTS } from '../mage/elements.js';
import { AIM_NOTE, PASSIVES, bossNote, chargePart, dashPage, healPage, heavyStun, percent, pixels, seconds, shotChargePart, sneakNote, ultimateNotes } from './common.js';

const { arcane, fire, water } = ELEMENTS;
const { ice } = water;

const BOLTS = {
  arcane: {
    name: 'Page bolt',
    text: {
      standard: 'Send a page of your book at your target. It hits the first enemy in its way and leaves a [[mark|attack/stack]] on it. Hold the button to keep shooting while the [[heavy attack|heavy/charge]] rests.',
      simple: 'Shoot a page. It leaves a [[mark|attack/stack]] on the enemy.',
    },
  },
  fire: {
    name: 'Fire bolt',
    text: {
      standard: 'Send a flame at your target. It hits the first enemy in its way and sets it on [[fire|attack/stack]]. Hold the button to keep shooting while the [[heavy attack|heavy/charge]] rests.',
      simple: 'Shoot a flame. It sets the enemy on [[fire|attack/stack]].',
    },
  },
  water: {
    name: 'Water bolt',
    text: {
      standard: 'Send a drop at your target. It hits the first enemy in its way and [[soaks|attack/stack]] it. Hold the button to keep shooting while the [[heavy attack|heavy/charge]] rests.',
      simple: 'Shoot water. It makes the enemy [[wet|attack/stack]].',
    },
  },
};

const STACKS = {
  arcane: () => ({
    name: 'Marks',
    text: {
      standard: 'Every bolt that hits leaves a mark. A mark does nothing by itself, but your [[Arcane Burst|heavy/burst]] sets it off for a lot of damage. A new mark starts the time again for all of them.',
      simple: 'Marks explode when your [[heavy attack|heavy/burst]] hits them.',
    },
    notes: ['Small stars around the enemy show how many it has.'],
    rows: [
      ['At most', `${arcane.max} marks`],
      ['Last', seconds(arcane.time)],
    ],
  }),
  fire: () => ({
    name: 'Burns',
    text: {
      standard: 'Every bolt that hits adds a burn, and burns hurt all the time. Your [[Lightning|heavy/lightning]] makes them [[explode|heavy/blast]]. A new burn starts the time again for all of them.',
      simple: 'Burns hurt all the time. Your [[heavy attack|heavy/lightning]] makes them explode.',
    },
    notes: ['Small flames around the enemy show how many it has.', 'Burning does not put out the marks of a blue attack.'],
    rows: [
      ['Each burn', `${percent(fire.tick.damage)} every ${seconds(fire.tick.every)}`],
      ['At most', `${fire.max} burns`],
      ['Last', seconds(fire.time)],
    ],
  }),
  water: () => ({
    name: 'Soaks',
    text: {
      standard: 'Every bolt that hits soaks the enemy more, and each soak makes it walk slower. Your [[Ice|heavy/ice]] freezes soaked enemies. A new soak starts the time again for all of them.',
      simple: 'Wet enemies are slower. Your [[heavy attack|heavy/ice]] freezes them.',
    },
    notes: ['Small drops around the enemy show how many it has.', 'Slows bosses only half as much.', 'An enemy in ice cannot be soaked.'],
    rows: [
      ['Each soak', `${percent(water.slow)} slower`],
      ['At most', `${water.max} soaks`],
      ['Last', seconds(water.time)],
    ],
  }),
};

const attackPage = ({ classDef: { attack }, attackSpeed, heavy: { element } }) => ({
  slot: 'attack',
  label: 'Attack',
  parts: [
    {
      id: 'bolt',
      ...BOLTS[element],
      notes: ['Rocks stop the bolt.', 'Puts out one of the two marks of a blue attack.', sneakNote()],
      rows: [
        ['Damage', percent(ELEMENTS[element].bolt.multiplier)],
        ['One bolt every', seconds(attackSpeed)],
        ['Range', pixels(attack.bolt.range)],
        ['Targets', 'The first in its way'],
      ],
    },
    { id: 'stack', ...STACKS[element]() },
  ],
});

const hitRows = (heavy) => [
  ['Damage at full charge', percent(heavy.maxMultiplier)],
  ['Without a charge', percent(heavy.heavyBaseMultiplier)],
];
const placeRows = (heavy, stunLabel = 'Stun') => [
  ['Area', pixels(heavy.radius)],
  ['Range', pixels(heavy.range)],
  [stunLabel, heavyStun()[1]],
];
const HEAVY_NOTES = ['Breaks a blue attack at once.', 'Rocks shorten the range.'];

const HEAVIES = {
  arcane: (heavy) => [
    {
      id: 'burst',
      name: 'Arcane Burst',
      text: {
        standard: 'Let go to burst the air at your target. Everyone there is hit once, and every [[mark|attack/stack]] on them goes off and adds damage. The marks are used up.',
        simple: 'Let go to make all [[marks|attack/stack]] at your target explode.',
      },
      notes: [...HEAVY_NOTES, 'An enemy that steps aside keeps its marks.', '[[Blink|defend/blink]] makes it ready at once.'],
      rows: [
        ...hitRows(heavy),
        ['Each mark', `+${percent(heavy.perMark)}`],
        [`Full, with ${arcane.max} marks`, percent(heavy.maxMultiplier + heavy.perMark * arcane.max)],
        ...placeRows(heavy),
      ],
    },
  ],
  fire: (heavy) => [
    {
      id: 'lightning',
      name: 'Lightning',
      text: {
        standard: 'Let go to call lightning down on your target. Everyone there is hit once. If one of them [[burns|attack/stack]], it [[explodes|heavy/blast]], and the lightning jumps on to other burning enemies.',
        simple: 'Let go to call lightning. Burning enemies [[explode|heavy/blast]].',
      },
      notes: [...HEAVY_NOTES, 'An enemy that steps aside keeps its burns.', 'It also blows up your [[wall of fire|skill/wall]].'],
      rows: [
        ...hitRows(heavy),
        ...placeRows(heavy),
        ['Jumps', `${heavy.jumps} at most`],
        ['Each jump', pixels(heavy.jumpRange), { from: 'heavy.jumpRange' }],
      ],
    },
    {
      id: 'blast',
      name: 'Explosions',
      text: {
        standard: 'A burning enemy struck by your [[Lightning|heavy/lightning]] explodes. The more burns it has, the harder. It takes most of the damage itself, and everyone close to it takes some. The burns are used up.',
        simple: 'Burning enemies explode and hurt those near them.',
      },
      notes: ['An explosion does not set off another one. Only the lightning does.', 'It does not put out the marks of a blue attack.'],
      rows: [
        ['Each burn', percent(heavy.blastSelf)],
        [`With ${fire.max} burns`, percent(heavy.blastSelf * fire.max)],
        ['Others, each burn', percent(heavy.blastOthers)],
        ['Area', pixels(heavy.blastRadius)],
      ],
    },
  ],
  water: (heavy) => [
    {
      id: 'ice',
      name: 'Ice',
      text: {
        standard: 'Let go to let the cold bloom at your target. Everyone there is hit once, and [[soaked|attack/stack]] enemies freeze. More soaks hold them longer. The next hit [[shatters|passives/shatter]] the ice.',
        simple: 'Let go to freeze [[wet|attack/stack]] enemies.',
      },
      notes: [...HEAVY_NOTES, bossNote('held'), 'A blue attack cannot be frozen.', 'Held once, an enemy cannot be held again for a while. The ice still forms and shatters.', '[[Blink|defend/blink]] makes it ready at once.'],
      rows: [
        ...hitRows(heavy),
        [`Freeze, ${water.max} soaks`, seconds(heavy.freezeTime), { from: 'heavy.freezeTime' }],
        ['Ice stays after', seconds(ice.linger)],
        ['Held again after', seconds(ice.wait)],
        ['Bosses again after', seconds(ice.bossWait)],
        ...placeRows(heavy, 'Stun if not frozen'),
      ],
    },
  ],
};

const heavyPage = ({ heavy }) => ({
  slot: 'heavy',
  label: 'Heavy',
  parts: [shotChargePart(heavy), ...HEAVIES[heavy.element](heavy)],
});

const LOADS = { arcane: 'marks', fire: 'burns', water: 'soaks' };

const guardPage = ({ classDef: { skill }, heavy, ultimate }) => ({
  slot: 'defend',
  label: 'Guard',
  parts: [
    {
      id: 'blink',
      name: 'Blink',
      text: {
        standard: `If a gold attack lands just after you press this, you vanish and appear farther away. The attacker holds all its [[${LOADS[heavy.element]}|attack/stack]] at once, and your [[heavy attack|heavy/charge]] is ready. You get one [[dash|dash/dash]] back. If nothing lands, you only lose a moment.`,
        simple: 'Use it just before a gold attack hits you. You jump away, and your heavy attack is ready.',
      },
      notes: ['Works on gold attacks only. Red, blue and white still hit.', 'You jump the way you move, or away from the attacker.', 'It deals no damage and does not stun the attacker.'],
      rows: [
        ['Press before the hit', `at most ${seconds(CONFIG.defend.window)}`],
        ['Distance', pixels(skill.distance)],
        ['On the attacker', `${skill.stacks} ${LOADS[heavy.element]}`],
        ['Cannot be hurt after', seconds(skill.invincibility)],
        ['Dashes back', CONFIG.combat.parryDashRefund],
        ultimate && ['Ultimate charge', `+${percent(CONFIG.ultimate.defenseCharge)}`],
      ],
    },
  ],
});

const SKILLS = {
  pyromancer: (skill) => [
    {
      id: 'wall',
      name: skill.name,
      text: {
        standard: 'Raise a wall of fire across your target. Whoever stands in it is hit again and again, and each hit adds a [[burn|attack/stack]]. Your [[Lightning|heavy/lightning]] makes the whole wall [[explode|skill/blast]].',
        simple: 'Make a wall of fire. Enemies in it burn.',
      },
      notes: [AIM_NOTE, 'Breaks a blue attack at once.', 'Enemies can walk through it.', 'Rocks make it shorter.'],
      rows: [
        ['Each hit', `${percent(skill.tickMultiplier)} every ${seconds(skill.interval)}`],
        ['Lasts', seconds(skill.duration)],
        ['Length', pixels(skill.length), { from: 'skill.length' }],
        ['Range', pixels(skill.castRange)],
        ['Cooldown', seconds(skill.cooldown)],
      ],
    },
    {
      id: 'blast',
      name: 'Wall explosion',
      text: {
        standard: 'When your [[Lightning|heavy/lightning]] lands on the wall or jumps to an enemy at it, the wall explodes along its whole length. Everyone near it is hit once, and the wall is gone.',
        simple: 'Hit the wall with lightning to blow it up.',
      },
      notes: ['Breaks a blue attack at once.', 'Without lightning, the wall just burns out.'],
      rows: [
        ['Damage', percent(skill.blastMultiplier), { from: 'skill.blastMultiplier' }],
        ['Around the wall', pixels(skill.blastRadius)],
      ],
    },
  ],
  cryomancer: (skill) => [
    {
      id: 'pool',
      name: skill.name,
      text: {
        standard: 'Open a whirlpool at your target. It pulls everyone inside to its middle and hits them again and again. Each hit adds a [[soak|attack/stack]], and the last one soaks them fully, ready for your [[Ice|heavy/ice]].',
        simple: 'A whirlpool pulls enemies together and makes them wet.',
      },
      notes: [AIM_NOTE, 'Breaks a blue attack at once.', 'Bosses are hit and soaked, but not pulled.', 'Rocks hold enemies back.'],
      rows: [
        ['Damage in total', percent(skill.totalMultiplier)],
        ['Hits', skill.ticks],
        ['Lasts', seconds(skill.duration)],
        ['Area', pixels(skill.radius), { from: 'skill.radius' }],
        ['Range', pixels(skill.castRange)],
        ['Cooldown', seconds(skill.cooldown), { from: 'skill.cooldown' }],
      ],
    },
  ],
};

const ULTIMATES = {
  cataclyst: (ultimate) => [
    {
      id: 'meteor',
      name: ultimate.name,
      text: {
        standard: 'A burning rock falls from the sky on your target. Everyone in the area is hit at the same time for full damage, and whoever is left keeps [[burning|ultimate/embers]].',
        simple: 'A huge burning rock falls from the sky. Enemies keep burning after it.',
      },
      notes: [AIM_NOTE, ...ultimateNotes()],
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Area', pixels(ultimate.radius)],
        ['Range', pixels(ultimate.castRange)],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
    {
      id: 'embers',
      name: 'Lasting burns',
      text: {
        standard: 'Whoever survives the meteor has every [[burn|attack/stack]] at once. For a while your [[Lightning|heavy/lightning]] does not use these burns up, so the same enemy can [[explode|heavy/blast]] again.',
        simple: 'Enemies left keep burning, even after your lightning.',
      },
      rows: [
        ['Burns', ultimate.burns],
        ['Last', seconds(ultimate.burnTime)],
      ],
    },
  ],
  winterborn: (ultimate) => [
    {
      id: 'wave',
      name: ultimate.name,
      text: {
        standard: 'A giant wave runs toward your target, freezes solid and breaks. Everyone in its lane is hit at the same time for full damage, and whoever is left is frozen. The next hit [[shatters|passives/shatter]] that ice too.',
        simple: 'A giant wave freezes and breaks. Enemies left are frozen.',
      },
      notes: [AIM_NOTE, ...ultimateNotes(), 'It holds enemies even when they were frozen a moment ago.', bossNote('held'), 'A blue attack cannot be frozen.'],
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Length', pixels(ultimate.length)],
        ['Width', pixels(ultimate.width)],
        ['Freeze', seconds(ultimate.freeze)],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
  ],
};

const PASSIVE_PARTS = {
  emberMage: (passive) => ({
    id: 'spread',
    name: passive.name,
    tag: passive.label,
    text: {
      standard: 'When an enemy dies while it [[burns|attack/stack]], its fire jumps to the nearest enemies. Each of them gets as many burns as it had.',
      simple: 'When a burning enemy dies, the fire jumps to others.',
    },
    notes: ['It works whatever killed the enemy: a bolt, a burn or an [[explosion|heavy/blast]].', 'No enemy can have more than the usual burns.'],
    rows: [
      ['Jumps to', `${passive.spread} enemies`, { from: 'passive.spread' }],
      ['Within', pixels(passive.radius)],
    ],
  }),
  tideMage: (passive) => ({
    id: 'shatter',
    name: passive.name,
    tag: passive.label,
    text: {
      standard: 'The next hit on an enemy in [[ice|heavy/ice]] breaks it. That hurts the enemy a lot and everyone near it a little. The more [[soaks|attack/stack]] it was frozen with, the harder it breaks.',
      simple: 'Hit a frozen enemy to break the ice. It hurts everyone near it.',
    },
    notes: ['Any bolt, heavy attack, skill or ultimate breaks it.', 'Breaking it sets the enemy free.', 'Broken ice does not break other ice.'],
    rows: [
      [`Damage, ${passive.soaks} soaks`, percent(passive.multiplier)],
      ['Others near it', percent(passive.others)],
      ['With 1 soak', percent(passive.multiplier / passive.soaks)],
      ['Area', pixels(passive.radius), { from: 'passive.radius' }],
    ],
  }),
};

export const magePages = (kit) => {
  const { stages, passive, skill, ultimate } = kit;
  const [first, second, third] = stages;
  return [
    attackPage(kit),
    heavyPage(kit),
    dashPage({ ultimate }),
    guardPage(kit),
    skill && { slot: 'skill', label: 'Skill', parts: SKILLS[second.id](skill) },
    ultimate && { slot: 'ultimate', label: 'Ultimate', parts: [...ULTIMATES[third.id](ultimate), chargePart({ ...ultimate, defense: 'Blink, perfect dodge' })] },
    healPage(),
    passive && { ...PASSIVES, parts: [PASSIVE_PARTS[first.id](passive)] },
  ];
};
