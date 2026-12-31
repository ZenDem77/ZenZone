import { BEASTS, BEAST_RULES } from '../beasts.js';
import { AIM_NOTE, PASSIVES, bossNote, chargePart, dashPage, evadePage, healPage, heavyStun, percent, pixels, seconds, shotChargePart, sneakNote, ultimateNotes } from './common.js';

const { wolf, hound, bear } = BEASTS;

const attackPage = ({ classDef: { attack }, attackSpeed, stages }) => ({
  slot: 'attack',
  label: 'Attack',
  parts: [
    {
      id: 'bolt',
      name: 'Bell bolt',
      text: {
        standard: 'Ring your bell and send a bolt at your target. It hits the first enemy in its way, and that enemy becomes the target of all your [[beasts|passives/beasts]]. Hold the button to keep shooting while the [[heavy attack|heavy/charge]] rests.',
        simple: 'Shoot a bolt. Your [[beasts|passives/beasts]] attack the enemy it hits.',
      },
      notes: ['Rocks stop the bolt.', 'Puts out one of the two marks of a blue attack.', stages[0]?.id === 'houndmaster' && 'Bolts that hit also call hounds. See [[Blood Scent|passives/scent]].', sneakNote()],
      rows: [
        ['Damage', percent(attack.bolt.multiplier)],
        ['One bolt every', seconds(attackSpeed)],
        ['Range', pixels(attack.bolt.range)],
        ['Targets', 'The first in its way'],
      ],
    },
  ],
});

const heavyRows = (heavy) => [
  ['Damage at full charge', percent(heavy.maxMultiplier), { from: 'heavy.maxMultiplier' }],
  ['Without a charge', percent(heavy.heavyBaseMultiplier)],
  ['Area', pixels(heavy.radius), { from: 'heavy.radius' }],
  ['Range', pixels(heavy.range)],
  heavyStun(),
];

const HEAVY_NOTES = ['Breaks a blue attack at once.', 'Clever enemies may step aside.', 'Rocks shorten the range.'];

const callParts = (heavy) => [
  {
    id: 'call',
    name: 'Call',
    text: {
      standard: 'Let go to call a [[wolf|heavy/wolf]]. It jumps on your target and hits everyone where it lands, once each. Then it stays and fights for you.',
      simple: 'Let go to call a wolf. It jumps on your target.',
    },
    notes: [...HEAVY_NOTES, 'The wolf stays even when the jump misses.'],
    rows: heavyRows(heavy),
  },
  {
    id: 'wolf',
    name: 'Wolf',
    text: {
      standard: 'It bites whatever your [[beasts|passives/beasts]] are after. The longer you charged, the longer it stays. With two wolves out, a new one takes the place of the oldest.',
      simple: 'The wolf bites your target. Charge longer, and it stays longer.',
    },
    notes: ['A bite does not stop an enemy from attacking.'],
    rows: [
      ['Bite', `${percent(wolf.strike.multiplier)} every ${seconds(wolf.strike.every)}`],
      ['Stays', `${heavy.life.min} to ${seconds(heavy.life.max)}`],
      ['Wolves at once', `${wolf.most} at most`],
    ],
  },
];

const slamPart = (heavy) => ({
  id: 'slam',
  name: 'Bear slam',
  text: {
    standard: 'Let go to send your [[bear|passives/bear]]. It leaps to your target and slams the ground, and everyone there is hit once. Then it goes on fighting from there.',
    simple: 'Let go, and your bear jumps on your target.',
  },
  notes: [...HEAVY_NOTES, 'It takes the place of the wolves you called before.'],
  rows: heavyRows(heavy),
});

const heavyPage = ({ heavy, passive, stages }) => ({
  slot: 'heavy',
  label: 'Heavy',
  parts: [shotChargePart(heavy), ...(passive && stages[0].id === 'warden' ? [slamPart(heavy)] : callParts(heavy))],
});

const SKILLS = {
  packAlpha: (skill) => [
    {
      id: 'rush',
      name: skill.name,
      text: {
        standard: 'Call hounds, then send every beast you have at one spot. They land together and hit everyone there once. Each beast makes the hit stronger, the new hounds too.',
        simple: 'Call hounds and send every beast at one spot. More beasts, more damage.',
      },
      notes: [AIM_NOTE, 'Breaks a blue attack at once.', 'Your beasts stay there and go on fighting.', 'Does not stun.'],
      rows: [
        ['Damage', percent(skill.multiplier)],
        ['Each beast', `+${percent(skill.perBeast)}`],
        [`With ${BEAST_RULES.most} beasts`, percent(skill.multiplier + skill.perBeast * BEAST_RULES.most)],
        ['Calls', `${skill.hounds} hounds`, { from: 'skill.hounds' }],
        ['Area', pixels(skill.radius), { from: 'skill.radius' }],
        ['Range', pixels(skill.castRange)],
        ['Cooldown', seconds(skill.cooldown)],
      ],
    },
  ],
  beastbound: (skill) => [
    {
      id: 'trade',
      name: skill.name,
      text: {
        standard: 'You and your [[bear|passives/bear]] swap places. It slams the spot you left, hits everyone there once and stuns them. If it is too close, you land farther away, as far as the way is free.',
        simple: 'Swap places with your bear. It smashes the enemies you left behind.',
      },
      notes: ['Breaks a blue attack at once.', bossNote('stunned'), 'It ends a [[heavy attack|heavy/charge]] you are charging.', 'During [[One Heart|ultimate/heart]] you jump the way you move and slam where you land.'],
      rows: [
        ['Damage', percent(skill.multiplier)],
        ['Around your old spot', pixels(skill.radius)],
        ['Stun', seconds(skill.stun), { from: 'skill.stun' }],
        ['You move at least', pixels(skill.distance)],
        ['Cannot be hurt', seconds(skill.invincibility)],
        ['Cooldown', seconds(skill.cooldown), { from: 'skill.cooldown' }],
      ],
    },
  ],
};

const ULTIMATES = {
  wildSovereign: (ultimate) => [
    {
      id: 'hunt',
      name: ultimate.name,
      text: {
        standard: 'A stampede of wolves runs straight ahead. Everyone in its lane is hit at the same time for full damage. After it, your [[pack is full|ultimate/pack]].',
        simple: 'A huge pack of wolves runs over everyone.',
      },
      notes: [AIM_NOTE, ...ultimateNotes(), 'Rocks do not stop it.'],
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Length', pixels(ultimate.length)],
        ['Width', pixels(ultimate.width)],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
    {
      id: 'pack',
      name: 'Full pack',
      text: {
        standard: 'The stampede leaves you as many wolves and [[hounds|passives/scent]] as you can have, all with their full time. For a while every one of them bites faster.',
        simple: 'You get a full pack, and your beasts bite faster.',
      },
      notes: ['The beasts you had before leave.'],
      rows: [
        ['Wolves', wolf.most],
        ['Hounds', hound.most],
        ['Bite', `${percent(ultimate.haste)} faster`],
        ['For', seconds(ultimate.duration)],
      ],
    },
  ],
  titanWarden: (ultimate) => [
    {
      id: 'mountain',
      name: ultimate.name,
      text: {
        standard: 'A giant paw comes down on your target. Everyone in the area is hit at the same time for full damage. Your bear stands there after it, and it is a [[giant|ultimate/giant]].',
        simple: 'A giant paw smashes the ground. Then your bear is huge.',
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
      id: 'giant',
      name: 'Giant bear',
      text: {
        standard: 'For a while your [[bear|passives/bear]] is huge. Its swipes hit harder and reach farther.',
        simple: 'Your bear is huge. It hits harder and reaches farther.',
      },
      notes: ['Its [[slam|heavy/slam]] and Trade Places stay as strong as before.'],
      rows: [
        ['Swipe damage', `+${percent(ultimate.stronger)}`],
        ['Swipe reach', `+${percent(ultimate.wider)}`],
        ['Lasts', seconds(ultimate.duration)],
      ],
    },
  ],
  wildheart: (ultimate) => [
    {
      id: 'heart',
      name: ultimate.name,
      text: {
        standard: 'You and your [[bear|passives/bear]] become one. Everyone around you is hit at the same time for full damage. For a while after it, you fight with [[claws|ultimate/claws]].',
        simple: 'You and your bear become one and hit everyone near you.',
      },
      notes: ultimateNotes(),
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Around you', pixels(ultimate.radius)],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
    {
      id: 'claws',
      name: 'Claws',
      text: {
        standard: 'While you are one, your [[bolts|attack/bolt]] turn into big claws. They fly through every enemy on their way and hit each of them once.',
        simple: 'Your shots turn into big claws that fly through enemies.',
      },
      notes: ['The bear does not swipe meanwhile, because it is inside you.', 'Your heavy attack still sends it to [[slam|heavy/slam]].'],
      rows: [
        ['Damage', percent(ultimate.claw)],
        ['One every', seconds(ultimate.clawEvery)],
        ['Range', pixels(ultimate.boost.claws.range)],
        ['Lasts', seconds(ultimate.duration)],
      ],
    },
  ],
};

const BEASTS_PART = {
  id: 'beasts',
  name: 'Your beasts',
  tag: 'How they fight',
  text: {
    standard: 'They attack the last enemy your [[bolt|attack/bolt]] hit. Without one they go for a boss, then for the nearest enemy that is already fighting. When you stop attacking, they come back to you.',
    simple: 'They attack the enemy your [[bolt|attack/bolt]] hit last.',
  },
  notes: ['Enemies never attack them.', 'They never wake a sleeping enemy on their own.', 'Their bites do not put out the marks of a blue attack.', 'They leave when you fall or go to another place.'],
  rows: [
    ['At once', `${BEAST_RULES.most} at most`],
    ['Come back after', seconds(BEAST_RULES.calmAfter)],
    ['Stay within', pixels(BEAST_RULES.leash)],
  ],
};

const PASSIVE_PARTS = {
  houndmaster: (passive) => ({
    id: 'scent',
    name: passive.name,
    tag: passive.label,
    text: {
      standard: 'Every enemy you defeat calls a hound, and so does every few [[bolts|attack/bolt]] that hit. A hound fights like your other [[beasts|passives/beasts]], but bites more weakly.',
      simple: 'Defeat enemies to get hounds. They fight for you.',
    },
    notes: ['Enemies your beasts defeat count too.', 'With all hounds out, a new one takes the place of the oldest.'],
    rows: [
      ['A hound every', `${passive.bolts} bolt hits`, { from: 'passive.bolts' }],
      ['Each fallen enemy', '1 hound'],
      ['Bite', `${percent(hound.strike.multiplier)} every ${seconds(hound.strike.every)}`],
      ['Stays', seconds(hound.life)],
      ['Hounds at once', `${hound.most} at most`],
    ],
  }),
  warden: (passive) => ({
    id: 'bear',
    name: passive.name,
    tag: passive.label,
    text: {
      standard: 'A great bear takes the place of your wolves and never leaves. It swipes at its target and also hits others in front of it. Your [[heavy attack|heavy/slam]] sends it to slam.',
      simple: 'A big bear stays with you. Your heavy attack makes it jump and slam.',
    },
    notes: ['It chooses its target like all your [[beasts|passives/beasts]].', 'It cannot be hurt.', 'A swipe does not stop an enemy from attacking.'],
    rows: [
      ['Swipe', percent(passive.swipe)],
      ['Others in front', percent(passive.sideSwipe)],
      ['One every', seconds(passive.every), { from: 'passive.every' }],
      ['Reach', `${pixels(bear.strike.range)}, ${bear.strike.arc}°`],
    ],
  }),
};

export const summonPages = (kit) => {
  const { stages, passive, skill, ultimate } = kit;
  const [first, second, third] = stages;
  return [
    attackPage(kit),
    heavyPage(kit),
    dashPage({ ultimate }),
    evadePage(kit, ['Your [[beasts|passives/beasts]] are not slowed.']),
    skill && { slot: 'skill', label: 'Skill', parts: SKILLS[second.id](skill) },
    ultimate && { slot: 'ultimate', label: 'Ultimate', parts: [...ULTIMATES[third.id](ultimate), chargePart({ ...ultimate, defense: 'Evade, perfect dodge' })] },
    healPage(),
    { ...PASSIVES, parts: [BEASTS_PART, passive && PASSIVE_PARTS[first.id](passive)] },
  ];
};
