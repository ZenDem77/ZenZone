import { CONFIG } from '../config.js';
import { BLOOD } from '../reaper/blood.js';
import { CHAIN_CUTS, CHAIN_INTERVAL } from '../reaper/chains.js';
import { SCYTHE_HOOK } from '../reaper/combat.js';
import { PASSIVES, chargePart, dashPage, healPage, heavyStun, percent, pixels, seconds, sneakNote, ultimateNotes } from './common.js';

const { cost, drained, floor, losses, marks } = BLOOD;
const { carve, pounce, wound1, wound2, butchery1, butchery2 } = CHAIN_CUTS;

const ofHp = (share) => `${percent(share)} of max HP`;

const attackPage = ({ classDef: { attack }, attackSpeed, stages }) => {
  const { cuts, others, restart, grace, tired, slips } = attack;
  const combos = stages.length > 0;
  return {
    slot: 'attack',
    label: 'Attack',
    parts: [
      {
        id: 'swings',
        name: 'Three swings',
        text: {
          standard: 'Two wide swings in front of you, then a third that goes all the way around. When the third one hits, it spills some of your own [[blood|passives/blood]].',
          simple: 'Attack three times. The third swing hits all around you and costs some HP.',
        },
        notes: ['A miss costs no blood.', 'Puts out one of the two marks of a blue attack.', combos && 'What your [[skill|skill/cuts]] does depends on how many swings came before it.', sneakNote()],
        rows: [
          ['Swings 1, 2', `${percent(cuts[0].multiplier)} each`],
          ['Swing 3', percent(cuts[2].multiplier)],
          ['One every', seconds(attackSpeed)],
          ['Reach', `${pixels(cuts[0].reach)}, ${cuts[0].arcDegrees}°`],
          ['Reach, swing 3', `${pixels(cuts[2].reach)}, all around`],
          ['Other enemies', percent(others)],
          ['Swing 3 costs', ofHp(cost)],
          ['Starts again after', seconds(restart)],
          ['After a dash or hook', seconds(grace)],
        ],
      },
      combos && {
        id: 'steps',
        name: 'Combo steps',
        text: {
          standard: 'Every swing and every cut is a step. In the middle of a combo, a [[perfect dodge|dash/perfect]] or a [[hook|defend/hook]] counts as one cut: the next cut hits for both and spills blood for both.',
          simple: 'Dodge or hook in the middle of a combo, and you need one cut less.',
        },
        notes: ['The last cut of a combo must always be your own.', 'Only one such step can wait at a time.', 'A swing or a cut that a dash or a hook stopped is not lost. Do it again.', 'White and blue hits take no steps.'],
        rows: [
          ['Red hit', `-${slips.red} step`],
          ['Gold hit', `-${slips.gold} steps`],
          ['Go on within', seconds(restart)],
          ['After a dash or hook', seconds(grace)],
        ],
      },
      combos && {
        id: 'tired',
        name: 'Tired swings',
        text: {
          standard: 'If you swing on after the third swing without a cut, you get tired, and your swings hit more weakly. Finish any combo, or stop swinging for a moment, and you are fresh again.',
          simple: 'Only swinging makes you weaker. Finish combos to stay strong.',
        },
        notes: ['Tired swings still count for your combos.'],
        rows: [
          ['Tired swings deal', percent(tired.share)],
          ['Rest', seconds(tired.lasts)],
        ],
      },
    ],
  };
};

const DRINKS = [
  {
    id: 'none',
    name: 'No blood',
    text: {
      standard: 'Without enough spilled blood you only make one swing in front of you. You do not vanish and you do not heal.',
      simple: 'One simple swing. It does not heal.',
    },
    notes: ['It still breaks a blue attack at once.', 'It does not stun.'],
  },
  {
    id: 'sip',
    name: 'Sip',
    text: {
      standard: 'You vanish for a moment and cut everyone around your target a few times. It is small, but it is quick and gives back a little HP.',
      simple: 'Vanish and cut a few times. Heals a little.',
    },
  },
  {
    id: 'gulp',
    name: 'Gulp',
    text: {
      standard: 'You vanish for longer and cut a wider area more often. You get back twice as much HP as with a [[Sip|heavy/sip]].',
      simple: 'Vanish and cut a wide area. Heals more.',
    },
  },
  {
    id: 'drain',
    name: 'Drain',
    text: {
      standard: 'You use up all your blood, vanish and cut everyone in a huge area from every side. It is your hardest hit and heals the most.',
      simple: 'Your hardest hit. It heals the most.',
    },
  },
];

const drinkPart = (index, { heavy, classDef: { attack } }) => {
  const { phases, hits: fullHits, maxMultiplier, others } = heavy;
  const { time, multiplier, hits, gone, area, reach, arcDegrees } = phases[index];
  if (index === 0) {
    return {
      ...DRINKS[0],
      rows: [
        ['Damage', percent(multiplier)],
        ['Other enemies', `${percent(attack.others)} of it`],
        ['Hold for', seconds(time)],
        ['Reach', `${pixels(reach)}, ${arcDegrees}°`],
      ],
    };
  }
  const last = index === phases.length - 1;
  return {
    notes: ['Breaks a blue attack at once.', 'Nothing can hurt you while you are gone.', last ? 'The fight stands still for a moment before you vanish.' : 'You can also let go here with more blood. The rest stays.', last && heavy.burst && 'It ends in a [[burst|heavy/burst]].'],
    ...DRINKS[index],
    rows: [
      ['Damage, all cuts', percent(last ? maxMultiplier : multiplier), last ? { from: 'heavy.maxMultiplier' } : {}],
      ['Cuts', last ? fullHits : hits, last ? { from: 'heavy.hits' } : {}],
      ['Other enemies', `${percent(others)} of it`],
      ['Area', pixels(area)],
      ['Hold for', seconds(time)],
      ['You are gone for', seconds(gone)],
      ['Heals', ofHp(marks[index - 1].share)],
      heavyStun(),
    ],
  };
};

const heavyPage = (kit) => {
  const { heavy, stages } = kit;
  const { phases, burst, heal, moveShare, reachTarget, encore } = heavy;
  const wounds = stages.length > 0;
  return {
    slot: 'heavy',
    label: 'Heavy',
    parts: [
      {
        id: 'charge',
        name: 'Drink',
        text: {
          standard: 'Hold attack and let go. You vanish, cut your target from every side and land behind it. The more [[blood|passives/blood]] you spilled, the bigger it gets: [[Sip|heavy/sip]], [[Gulp|heavy/gulp]] or [[Drain|heavy/drain]]. The blood it uses comes back as HP.',
          simple: 'Hold attack, then let go. More spilled [[blood|passives/blood]] makes it stronger. It heals you.',
        },
        notes: ['The HP comes back even when you hit nobody.', wounds && `If it hits a [[wounded|skill/wound]] enemy, you heal ${percent(heal)} more, once.`, wounds && 'It never counts as dropping a combo.', 'A [[dash|dash/dash]] keeps the charge. A stun ends it.', encore && 'After a combo, a full one opens [[Encore|skill/encore]].'],
        rows: [
          ...phases.slice(1).map(({ time }, index) => [DRINKS[index + 1].name, `${seconds(time)}, ${percent(marks[index].share)} blood`]),
          ['Target within', pixels(reachTarget)],
          ['Move speed', percent(moveShare)],
          ['Cooldown', 'None'],
        ],
      },
      ...DRINKS.map((drink, index) => drinkPart(index, kit)),
      burst && {
        id: 'burst',
        name: 'Burst',
        text: {
          standard: 'A full [[Drink|heavy/drain]] ends in a burst. It hits everyone in the area once more, all for the same damage.',
          simple: 'Your biggest heavy attack ends in an explosion.',
        },
        notes: ['Breaks a blue attack at once.'],
        rows: [
          ['Damage', percent(burst)],
          ['Area', pixels(phases.at(-1).area)],
          heavyStun(),
        ],
      },
    ],
  };
};

const guardPage = ({ ultimate, stages }) => {
  const { perfect, multiplier, invincibility, stun } = SCYTHE_HOOK;
  const combos = stages.length > 0;
  const rows = (kind) => [
    ['Damage', percent(multiplier)],
    ['Stun', seconds(stun[kind])],
    ['Dashes back', CONFIG.combat.parryDashRefund],
    ['Cannot be hurt after', seconds(invincibility)],
    ultimate && ['Ultimate charge', `+${percent(CONFIG.ultimate.defenseCharge)}`],
  ];
  return {
    slot: 'defend',
    label: 'Guard',
    parts: [
      {
        id: 'hook',
        name: 'Hook',
        text: {
          standard: 'If a gold attack lands just after you press this, you catch the attacker with your scythe, swing it to your other side and stun it. You get one [[dash|dash/dash]] back. If nothing lands, you only lose a moment.',
          simple: 'Use it just before a gold attack hits you. You throw the enemy around you.',
        },
        notes: ['Works on gold attacks only. Red, blue and white still hit.', 'Hold a direction to choose the side.', 'Bosses do not move. You swing around them instead.', combos && 'It opens [[Payback|skill/payback]], or counts as a [[step|attack/steps]] of your combo.'],
        rows: [['Press before the hit', `at most ${seconds(CONFIG.defend.window)}`], ...rows('normal')],
      },
      {
        id: 'perfect',
        name: 'Perfect hook',
        text: {
          standard: 'The same [[hook|defend/hook]], pressed in the very last moment. It hits just as hard, but the enemy is stunned for longer.',
          simple: 'Press at the very last moment for a longer stun.',
        },
        rows: [['Press before the hit', `at most ${seconds(perfect)}`], ...rows('perfect')],
      },
    ],
  };
};

const CUT_NOTE = 'Breaks a blue attack at once.';

const skillPage = ({ skill, heavy, classDef: { attack } }) => {
  const { restart, grace, others } = attack;
  const butchery = butchery1.multiplier + butchery2.multiplier + skill.lastCut;
  const improved = { from: 'skill.lastCut' };
  return {
    slot: 'skill',
    label: 'Skill',
    parts: [
      {
        id: 'cuts',
        name: skill.name,
        text: {
          standard: 'Each use is one cut, and the [[swings|attack/swings]] before it decide which: none for a [[Pounce|skill/openers]], one for a [[Carve|skill/openers]], two for an [[Open Wound|skill/wound]], three for [[Butchery|skill/butchery]]. Every cut that hits spills [[blood|passives/blood]].',
          simple: 'What it does depends on how often you attacked before it. Every cut costs some HP.',
        },
        notes: ['Always ready. Your blood is the price.', 'A miss costs no blood.', 'Every cut breaks a blue attack at once.', 'Your target takes full damage, the others less.', 'If you stop in the middle of a combo, it is dropped.'],
        rows: [
          ['Each cut costs', ofHp(cost)],
          ['One every', seconds(CHAIN_INTERVAL)],
          ['Other enemies', percent(others)],
          ['Reach', pixels(wound1.reach)],
          ['Next step within', seconds(restart)],
          ['Cooldown', 'None'],
        ],
      },
      {
        id: 'openers',
        name: 'Pounce and Carve',
        text: {
          standard: 'Pounce: use it first, and you leap to the enemy. Carve: use it after one swing for a quick extra cut. After both you go on with the second [[swing|attack/swings]]. Neither is a combo of its own.',
          simple: 'First: a leap to the enemy. After one swing: a quick cut. Then go on with swing two.',
        },
        notes: [CUT_NOTE, 'Used again and again, it is only one weak leap after another.', 'Rocks stop the leap.'],
        rows: [
          ['Pounce', percent(pounce.multiplier)],
          ['Leap', `up to ${pixels(pounce.leap.distance)}`],
          ['Carve', percent(carve.multiplier)],
        ],
      },
      {
        id: 'wound',
        name: 'Open Wound',
        text: {
          standard: 'Attack twice, then use the skill twice. The second cut leaves an open wound on everyone it hits, and everything you do to a wounded enemy hurts more. After it you go on with the second [[swing|attack/swings]].',
          simple: 'Attack twice, then use the skill twice. Wounded enemies take more damage from you.',
        },
        notes: [CUT_NOTE, 'A new wound starts the time again. Wounds do not add up.', 'A [[Drink|heavy/charge]] that hits a wounded enemy heals more.'],
        rows: [
          ['Cuts', `${percent(wound1.multiplier)}, ${percent(wound2.multiplier)}`],
          ['Wounded take', `+${percent(skill.bonus)}`],
          ['Wound lasts', seconds(skill.lasts), { from: 'skill.lasts' }],
          ['Costs', ofHp(cost * 2)],
          ['Reach', `${pixels(wound1.reach)}, ${wound1.arcDegrees}°`],
        ],
      },
      {
        id: 'butchery',
        name: 'Butchery',
        text: {
          standard: 'Attack three times, then use the skill three times. These are your heaviest cuts, and the last one also hits enemies at your sides.',
          simple: 'Attack three times, then use the skill three times. It hits very hard.',
        },
        notes: [CUT_NOTE, 'With the third [[swing|attack/swings]] it costs blood four times.'],
        rows: [
          ['Cuts 1, 2', `${percent(butchery1.multiplier)} each`],
          ['Last cut', percent(skill.lastCut), improved],
          ['All three', percent(butchery), improved],
          ['Costs', ofHp(cost * 3)],
          ['Reach', `${pixels(butchery1.reach)}, ${butchery1.arcDegrees}°`],
          ['Last cut', `${pixels(CHAIN_CUTS.butchery3.reach)}, ${CHAIN_CUTS.butchery3.arcDegrees}°`],
        ],
      },
      {
        id: 'payback',
        name: 'Payback',
        text: {
          standard: 'After a [[perfect dodge|dash/perfect]] or a [[hook|defend/hook]], use the skill twice. It is an [[Open Wound|skill/wound]] without the swings.',
          simple: 'Dodge or hook just in time, then use the skill twice. It wounds.',
        },
        notes: [CUT_NOTE, 'One swing before it is fine.', 'A red hit in the middle lets you start it again.'],
        rows: [
          ['Within', seconds(grace)],
          ['Cuts', `${percent(wound1.multiplier)}, ${percent(wound2.multiplier)}`],
          ['Costs', ofHp(cost * 2)],
        ],
      },
      heavy.encore && {
        id: 'encore',
        name: 'Encore',
        text: {
          standard: 'Finish a combo, then hit with a [[Drain|heavy/drain]]. Now use the skill three times: it is the whole [[Butchery|skill/butchery]] without the swings.',
          simple: 'Do a combo, then your biggest heavy attack. Then use the skill three times.',
        },
        notes: ['Any finished combo since the last Drain is enough, but not another Encore.', 'Attacking first gives up the chance.', 'It counts as a finished combo.'],
        rows: [
          ['Within', seconds(heavy.encore)],
          ['All three cuts', percent(butchery), improved],
          ['Costs', ofHp(cost * 3)],
        ],
      },
    ],
  };
};

const ultimatePage = ({ ultimate, classDef: { attack }, heavy }) => {
  const { duration, reduction, stunCut, damage, bleed, reach, cooldown, slips } = ultimate;
  return {
    slot: 'ultimate',
    label: 'Ultimate',
    parts: [
      {
        id: 'agony',
        name: ultimate.name,
        text: {
          standard: 'You turn the scythe on yourself. For a while you take far less damage, hits stun you for a shorter time, you deal more damage, and [[everything reaches farther|ultimate/wild]]. You bleed into your spilled [[blood|passives/blood]] the whole time.',
          simple: 'For a while you are very hard to kill, hit harder and reach farther. You also bleed.',
        },
        notes: ['It deals no damage itself.', ...ultimateNotes()],
        rows: [
          ['Lasts', seconds(duration)],
          ['Damage taken', `-${percent(reduction)}`],
          ['Your damage', `+${percent(damage)}`],
          ['Stuns on you', `${percent(stunCut)} shorter`],
          ['Bleeding', `${percent(bleed)} HP every second`],
          ['Enemy within', pixels(reach)],
          ['Cooldown from use', seconds(cooldown)],
        ],
      },
      {
        id: 'wild',
        name: 'Wild attacks',
        text: {
          standard: 'During Agony Divine every swing, cut, leap and [[Drink|heavy/charge]] reaches farther, and hits barely break your [[combo|attack/steps]].',
          simple: 'You reach farther, and red hits do not break your combo.',
        },
        rows: [
          ['Swings 1, 2', pixels(attack.cuts[0].wild.reach)],
          ['Swing 3', pixels(attack.cuts[2].wild.reach)],
          ['Open Wound', pixels(wound1.wild.reach)],
          ['Butchery', pixels(butchery1.wild.reach)],
          ['Leap', `up to ${pixels(pounce.wild.leap.distance)}`],
          ['Sip, Gulp', heavy.phases.slice(1, -1).map(({ wildArea }) => pixels(wildArea)).join(', ')],
          ['Drain', pixels(heavy.phases.at(-1).wildArea)],
          ['Red hit', slips.red ? `-${slips.red} step` : 'No steps lost'],
          ['Gold hit', `-${slips.gold} step`],
        ],
      },
      chargePart({ ...ultimate, defense: 'Hook, perfect dodge' }),
    ],
  };
};

const bloodPart = ({ stages, ultimate }) => ({
  id: 'blood',
  name: 'Spilled blood',
  tag: 'Your price',
  text: {
    standard: `The HP your attacks cost is not gone. It stays on your HP bar as a dark part, up to ${percent(marks.at(-1).share)} of your max HP, and [[Drink|heavy/charge]] turns it back into HP. Red, gold and blue hits spill some of it for good.`,
    simple: 'Your attacks cost HP. It stays as the dark part of your bar, and [[Drink|heavy/charge]] gives it back.',
  },
  notes: ['It never fades with time.', `Your own attacks never take you below ${percent(floor)} HP. Down there they are free, but fill only half as much blood.`, 'White hits spill nothing.', ultimate && '[[Agony Divine|ultimate/agony]] fills it by itself.'],
  rows: [
    ['Swing 3 that hits', `+${percent(cost)}`],
    stages.length > 0 && ['Each skill cut that hits', `+${percent(cost)}`],
    [`At ${percent(floor)} HP`, drained === 0.5 ? 'Half as much' : percent(drained)],
    ['Sip, Gulp, Drain', marks.map(({ share }) => percent(share)).join(', ')],
    ['Red or gold hit', `-${percent(losses.red)}`],
    ['Blue hit', `-${percent(losses.blue)}`],
  ],
});

const hystericsPart = ({ name, label, share, most, lasts }) => ({
  id: 'hysterics',
  name,
  tag: label,
  text: {
    standard: 'Every finished combo makes your swings and cuts faster for a while. [[Open Wound|skill/wound]], [[Butchery|skill/butchery]], [[Payback|skill/payback]] and [[Encore|skill/encore]] all count. A dropped combo ends it.',
    simple: 'Finish combos to attack faster. Dropping one ends it.',
  },
  notes: ['Each finished combo starts the time again.', 'A hit ends it only when it takes the last step of your combo.'],
  rows: [
    ['Each combo', `+${percent(share)} speed`, { from: 'passive.share' }],
    [`After ${most} combos`, `+${percent(share * most)} speed`, { from: 'passive.share' }],
    ['Lasts', seconds(lasts)],
  ],
});

const EXTRA_PARTS = {
  worseAndWorse: ({ name, label, share, most, lasts }) => ({
    id: 'worse',
    name,
    tag: label,
    text: {
      standard: 'Every combo you finish in a row makes the last cut of the next one stronger. The number stands on your blood bar and next to the name of each combo.',
      simple: 'Every combo in a row makes the last cut of the next one stronger.',
    },
    notes: ['A red, gold or blue hit ends it, even during [[Agony Divine|ultimate/agony]].', 'A dropped combo ends it too. White hits do not.', 'It counts for the last cut of every combo, also [[Encore|skill/encore]].'],
    rows: [
      ['Each combo', `+${percent(share)}`],
      [`After ${most} combos`, `+${percent(share * most)}`],
      ['Next combo within', seconds(lasts)],
    ],
  }),
  scent: ({ name, label }) => ({
    id: 'scent',
    name,
    tag: label,
    text: {
      standard: '[[Wounded|skill/wound]] enemies cannot heal, not even when a Mender helps them. They leave a dark trail, and a mark at the edge of the screen shows where they are.',
      simple: '[[Wounded|skill/wound]] enemies cannot heal, and you always see where they are.',
    },
    notes: ['It ends when the wound closes.'],
    rows: [],
  }),
  dread: ({ name, label, near }) => ({
    id: 'dread',
    name,
    tag: label,
    text: {
      standard: 'Enemies tremble and stare at you instead of attacking, and step back when you come close. Only the ones you hit fight back.',
      simple: 'Enemies are afraid and do not attack until you hit them.',
    },
    notes: ['Bosses, some quest enemies and a Legend you called are not afraid.', 'Enemies that walked all the way home are afraid again.'],
    rows: [['They step back within', pixels(near)]],
  }),
  notDoneYet: ({ name, label, share, rest, guard }) => ({
    id: 'last',
    name,
    tag: label,
    text: {
      standard: 'A hit that would kill you takes all your spilled [[blood|passives/blood]] instead. You stay alive with a little HP, and nothing can hurt you for a moment.',
      simple: 'With enough spilled [[blood|passives/blood]], a deadly hit does not kill you.',
    },
    notes: ['It works once in each boss fight, and elsewhere again after a while.'],
    rows: [
      ['Needs', `${percent(marks.at(-1).share / 2)} blood`],
      ['HP after it', ofHp(share)],
      ['Cannot be hurt', seconds(guard)],
      ['Ready again after', seconds(rest)],
      ['In a boss fight', 'Once'],
    ],
  }),
};

export const scythePages = (kit) => {
  const { passive, skill, ultimate, extras } = kit;
  return [
    attackPage(kit),
    heavyPage(kit),
    dashPage({ ultimate, perfectNotes: [skill && 'It opens [[Payback|skill/payback]], or counts as a [[step|attack/steps]] of your combo.'] }),
    guardPage(kit),
    skill && skillPage(kit),
    ultimate && ultimatePage(kit),
    healPage(),
    {
      ...PASSIVES,
      parts: [bloodPart(kit), passive && hystericsPart(passive), ...Object.entries(EXTRA_PARTS).map(([id, part]) => extras[id] && part(extras[id]))],
    },
  ];
};
