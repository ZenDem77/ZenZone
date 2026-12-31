import { CONFIG } from '../config.js';
import { DAGGER_FOLLOW, DAGGER_SHADOWS } from '../dagger/combat.js';
import { CURRENT } from '../dagger/current.js';
import { DOMAIN_CUTS, DOMAIN_ROWS } from '../dagger/domain.js';
import { DAGGER_NOTES_TEXT } from '../dagger/scrollChapters.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { PASSIVES, dashPage, healPage, percent, pixels, seconds } from './common.js';

const { gains, links, shackled } = CURRENT;
const BOLT_IDS = ['flick', 'spark', 'surge', 'bolt'];

const fills = (share) => `${Math.round(share * links * 100)}% of a link`;
const combo = (id) => DOMAIN_ROWS.find((row) => row.id === id);

const followRows = () => [
  ['Chain throw', percent(DAGGER_FOLLOW.throw.multiplier)],
  ['Throw reach', pixels(DAGGER_FOLLOW.reach)],
  ['Strike', percent(DAGGER_FOLLOW.second)],
  ['Strike, perfect', percent(DAGGER_FOLLOW.perfect)],
  ['Time for each attack', seconds(DAGGER_FOLLOW.window)],
  ['Fills', fills(gains.follow)],
  ['Fills, perfect', 'One link'],
];

const attackPage = ({ classDef: { attack }, attackSpeed }) => ({
  slot: 'attack',
  label: 'Attack',
  parts: [
    {
      id: 'string',
      name: 'Four cuts',
      text: {
        standard: 'One: you rush to your target. Two and three: you cut twice from one side, then twice from the other. Four: you are gone for a moment and cut from behind. Hold a direction to choose the side. All but the first leave a [[shadow|attack/shadows]].',
        simple: 'Attack four times. The last cut comes from behind.',
      },
      notes: ['Wait too long and you start again at one. A [[dash|dash/dash]] in between is fine.', 'You cannot be hurt while you are gone.', 'Each cut puts out marks of a blue attack.'],
      rows: [
        ['Cuts 1, 2, 3', `${percent(attack.cuts[0].multiplier)} each`],
        ['Cut 4', percent(attack.cuts[3].multiplier)],
        ['One every', seconds(attackSpeed)],
        ['Rush', pixels(attack.rush)],
        ['Reach', `${pixels(attack.reach)}, ${attack.arcDegrees}°`],
        ['Other enemies', percent(attack.others)],
        ['Starts again after', seconds(attack.restart)],
        ['Cut 4 fills', fills(gains.last)],
      ],
    },
    {
      id: 'shadows',
      name: 'Burnt shadows',
      text: {
        standard: 'Cuts two, three and four leave a shadow where you stood. A moment later it makes the same cut on your target again.',
        simple: 'Your cuts leave shadows. They cut again, a bit weaker.',
      },
      secret: { chapter: 'shadows', book: DAGGER_NOTES_TEXT.name, text: { standard: 'Each shadow that hits also fills your [[links|passives/current]] a little.', simple: 'Shadows that hit also fill your [[links|passives/current]].' } },
      notes: ['Shadows cannot put out the marks of a blue attack.'],
      rows: [
        ['Damage', `${percent(DAGGER_SHADOWS.share)} of the cut`],
        ['Cuts after', seconds(DAGGER_SHADOWS.after)],
        ['At once', `${DAGGER_SHADOWS.most} at most`],
        ['Reach', pixels(DAGGER_SHADOWS.reach)],
        ['Fills', fills(gains.shadow), { secret: true }],
      ],
    },
  ],
});

const BOLT_TEXTS = [
  {
    text: {
      standard: 'You flash through your target once and come out on the other side.',
      simple: 'You flash through the enemy once.',
    },
    notes: ['You can still dash, guard or heal during it.'],
  },
  {
    text: {
      standard: 'You flash through your target three times. The damage is split over the three hits.',
      simple: 'You flash through the enemy three times.',
    },
    notes: ['You can still dash, guard or heal during it. The hits still land.'],
  },
  {
    text: {
      standard: 'For a moment everything stands still. Then you strike through your target as a single bolt of black lightning.',
      simple: 'One huge strike through the enemy.',
    },
    notes: ['Nothing can hurt you until it lands.', 'Your doubles from [[Second Shadow|passives/double]] repeat it.'],
    needs: 'passive',
  },
];

const boltPart = (index, { heavy, passive }) => {
  const { name, time, multiplier, hits, reach } = heavy.phases[index];
  const top = index === heavy.phases.length - 1;
  const { text, notes, needs } = BOLT_TEXTS[index - 1];
  return {
    id: BOLT_IDS[index],
    name,
    text,
    notes: needs && !passive ? notes.slice(0, 1) : notes,
    rows: [
      ['Damage', percent(top ? heavy.maxMultiplier : multiplier), top && { from: 'heavy.maxMultiplier' }],
      hits > 1 && ['Hits', hits],
      ['Links spent', index],
      ['Charge', seconds(time)],
      ['Reach', pixels(reach)],
      ['Others in the way', percent(heavy.others)],
      ['Stun', seconds(CONFIG.combat.hitEffects.heavy.stagger)],
    ],
  };
};

const heavyPage = (kit) => {
  const { heavy } = kit;
  const [first] = heavy.phases;
  return {
    slot: 'heavy',
    label: 'Heavy',
    parts: [
      {
        id: 'charge',
        name: 'Charging',
        text: {
          standard: 'Hold attack and let go. How far it charges depends on your full [[links|passives/current]], and letting go spends them: one for [[Spark|heavy/spark]], two for [[Surge|heavy/surge]], three for [[Black Bolt|heavy/bolt]]. With no full link you only flick your daggers. You walk slower while you charge.',
          simple: 'Hold attack, then let go. Full [[links|passives/current]] make it stronger.',
        },
        notes: ['Let go early and you only spend what you reached.', 'A dash keeps the charge. A stun ends it.', 'Every level breaks a blue attack.'],
        rows: [
          ['No link: damage', percent(first.multiplier)],
          ['No link: charge', seconds(first.time)],
          ['No link: reach', pixels(first.reach)],
          ['Move speed', percent(heavy.moveShare)],
          ['Cooldown', 'None'],
        ],
      },
      ...[1, 2, 3].map((index) => boltPart(index, kit)),
    ],
  };
};

const reelPart = () => ({
  id: 'reel',
  name: 'Reel In',
  text: {
    standard: 'After a dash that avoided an attack, your next two attacks change. The first throws your chain, the second pulls you to the enemy and strikes. Then the [[four cuts|attack/string]] go on with the third.',
    simple: 'Dodge, then attack twice. The chain pulls you back to the enemy.',
  },
  notes: ['Dodging a white attack works too, but only a [[perfect dodge|dash/perfect]] gives the stronger strike.'],
  rows: followRows(),
});

const guardPage = ({ classDef: { skill }, ultimate, passive }) => ({
  slot: 'defend',
  label: 'Guard',
  parts: [
    {
      id: 'guard',
      name: 'Chain Guard',
      text: {
        standard: 'Hold the chain up for a moment. If a gold attack lands meanwhile, you catch it and stun the attacker. You get one [[dash|dash/dash]] back. In the very last moment it is a perfect parry, with a longer stun.',
        simple: 'Catch a gold attack just before it hits you. The enemy is stunned.',
      },
      notes: ['Works on gold attacks only.', 'It deals no damage itself, but it readies [[Backstab|defend/backstab]].', passive && 'It calls a double from [[Second Shadow|passives/double]].', 'You cannot attack or dash while the chain is up.'],
      rows: [
        ['Press before the hit', `at most ${seconds(CONFIG.defend.window)}`],
        ['Perfect', `at most ${seconds(skill.perfect)}`],
        ['Stun', seconds(skill.stun)],
        ['Stun, perfect', seconds(skill.perfectStun)],
        ['Dashes back', CONFIG.combat.parryDashRefund],
        ['Cannot be hurt after', seconds(skill.safe)],
        ['Perfect fills', fills(gains.perfectParry)],
        ultimate && ['Ultimate charge', `+${percent(CONFIG.ultimate.defenseCharge)}`],
      ],
    },
    {
      id: 'backstab',
      name: 'Backstab',
      text: {
        standard: 'After a [[guard|defend/guard]] that caught an attack, your next two attacks change. The first throws your chain, the second puts you behind the enemy and stabs. Then the [[four cuts|attack/string]] go on with the third.',
        simple: 'Guard, then attack twice. You stab the enemy from behind.',
      },
      notes: ['Only a perfect parry gives the stronger strike.'],
      rows: followRows(),
    },
  ],
});

const skillPage = (skill) => ({
  slot: 'skill',
  label: 'Skill',
  parts: [
    {
      id: 'shackle',
      name: skill.name,
      text: {
        standard: 'Throw a chain that hits your target and holds on. While it holds, your first cut reaches it from farther away, every [[shadow|attack/shadows]] cuts twice, and your [[links|passives/current]] fill faster. Use the skill again to [[snap|skill/snap]] it.',
        simple: 'Chain one enemy. You reach it from far away and fill your [[links|passives/current]] faster.',
      },
      notes: ['The chain does not hold the enemy still.', 'A perfect parry does not fill faster.', 'With nobody in reach it is not used up.'],
      rows: [
        ['Damage', percent(skill.multiplier)],
        ['Reach', pixels(skill.reach)],
        ['Holds', seconds(skill.lasts), { from: 'skill.lasts' }],
        ['First cut reaches', pixels(skill.clickReach)],
        ['Links fill', `${shackled} times as fast`],
        ['Cooldown', seconds(skill.cooldown)],
      ],
    },
    {
      id: 'snap',
      name: 'Snap',
      text: {
        standard: 'Use the skill again while the [[chain|skill/shackle]] holds. The chain breaks, and you strike from behind the enemy, from wherever you are.',
        simple: 'Use it again to break the chain and strike from behind.',
      },
      secret: { chapter: 'shackle', book: DAGGER_NOTES_TEXT.name, text: { standard: 'In the last second, when the chain hums, the same strike hits much harder.', simple: 'Wait for the last second. It hits much harder.' } },
      notes: ['If you wait too long, the chain falls off without a strike.', 'The cooldown runs from the throw, not from the Snap.'],
      rows: [
        ['Damage', percent(skill.snap)],
        ['In the last second', percent(skill.late), { from: 'skill.late', secret: true }],
      ],
    },
    {
      id: 'slip',
      name: 'Slip',
      text: {
        standard: 'Throw the chain while an enemy in reach is about to land a red or gold attack. Time stops, you slip behind it, and the chain hits harder. The attack is stopped and the enemy stunned.',
        simple: 'Use it when red or gold is coming. You slip behind the enemy.',
      },
      notes: ['Your doubles from [[Second Shadow|passives/double]] come at once, even while they rest.', 'It counts as a dodge, so [[Reel In|dash/reel]] is ready after it.'],
      rows: [
        ['Damage', percent(skill.slipped)],
        ['Stun', seconds(skill.slipStun)],
        ['Works on', 'Red, gold'],
        ['Cannot be hurt after', seconds(skill.safe)],
      ],
    },
  ],
});

const ultimatePage = (ultimate) => {
  const { last } = ultimate;
  const [thousand, gallows, execution] = ['thousand', 'gallows', 'execution'].map(combo);
  return {
    slot: 'ultimate',
    label: 'Ultimate',
    parts: [
      {
        id: 'nowhere',
        name: ultimate.name,
        text: {
          standard: 'Everyone around you is held. They cannot move or attack, and they take more damage. You cannot walk, dash, guard or charge either, but nothing can hurt you. Enemies and shots from outside stay out.',
          simple: 'Nobody near you can move or attack. Cut as fast as you can.',
        },
        notes: ['Holds bosses for the full time.', 'It ends early when nobody inside is left.', 'It deals no damage itself. Your [[cuts inside|ultimate/cuts]] do.', 'Damage you deal charges it.'],
        rows: [
          ['Lasts', seconds(ultimate.lasts)],
          ['Area', pixels(ultimate.radius)],
          ['Needs an enemy within', pixels(ultimate.castRange)],
          ['They take', `+${percent(ultimate.bonus)}`],
          ['Cooldown, once it ends', seconds(ultimate.cooldown)],
          ['Full after', `about ${ultimate.chargeHits} normal hits`],
        ],
      },
      {
        id: 'cuts',
        name: 'Cuts inside',
        text: {
          standard: 'Attack turns you into lightning that dashes through your target. The skill button chains it from where you stand. Both hit from any distance, and a shadow repeats each one.',
          simple: 'Attack and the skill button both hit your target from anywhere.',
        },
        notes: ['One press is one cut. Holding does nothing more.', 'Nothing in here charges the ultimate.'],
        rows: [
          ['Damage', percent(DOMAIN_CUTS.multiplier)],
          ['One every', seconds(DOMAIN_CUTS.every)],
          ['Shadow', `${percent(DOMAIN_CUTS.shadow)} of the cut`],
          ['Fills', fills(gains.cut)],
        ],
      },
      {
        id: 'rows',
        name: 'Three combos',
        text: {
          standard: 'Four presses in the right order end in a finishing blow on top of the last [[cut|ultimate/cuts]]. The first combo fills all your [[links|passives/current]], each one after it adds one link. A wrong order costs nothing.',
          simple: 'Four presses in the right order give an extra blow.',
        },
        notes: ['The orders are in The Loose Link, under Combos.', 'Gallows adds its time once.'],
        rows: [
          ['Thousand Cuts', `+${percent(thousand.multiplier)}`],
          ['Gallows', `+${percent(gallows.multiplier)}`],
          ['Gallows adds', seconds(gallows.extend)],
          ['Execution', `+${percent(execution.multiplier)}`],
          [`Below ${percent(execution.low)} HP`, `+${percent(execution.lowMultiplier)}`],
        ],
      },
      {
        id: 'last',
        name: last.name,
        text: {
          standard: 'Use the ultimate again inside, with three full [[links|passives/current]]. Your shadows strike your target one after another, then you cut through it. Everyone else inside is hit too, and whoever is left is stunned. That ends it.',
          simple: 'Use it again with full [[links|passives/current]]. Your shadows strike, then you.',
        },
        secret: { chapter: 'lastLink', book: DAGGER_NOTES_TEXT.name, text: { standard: 'Every [[combo|ultimate/rows]] you finish first makes it stronger, up to four.', simple: 'Finish [[combos|ultimate/rows]] first to make it stronger.' } },
        notes: [`Not in the first ${seconds(last.notBefore)}.`, 'It spends all three links.'],
        rows: [
          ['Your target', percent(last.multipliers[0])],
          ...last.multipliers.slice(1).map((multiplier, index) => [`After ${index + 1} ${index ? 'combos' : 'combo'}`, percent(multiplier), { secret: true }]),
          ['Everyone else', percent(last.others)],
          ['Stun', seconds(last.stun)],
        ],
      },
    ],
  };
};

const currentPart = (skill) => ({
  id: 'current',
  name: 'The Current',
  tag: 'Your links',
  text: {
    standard: 'Three chain links beside you, also shown above your HP. Your [[heavy attack|heavy/charge]] spends them. They never fade, and getting hit takes nothing away.',
    simple: 'Three links. Fill them, then use a [[heavy attack|heavy/charge]].',
  },
  notes: ['They empty when you fall.'],
  rows: [
    ['Cut four', fills(gains.last)],
    ['Reel In, Backstab', fills(gains.follow)],
    ['The same, perfect', 'One link'],
    ['Perfect parry', fills(gains.perfectParry)],
    skill && ['While chained', `${shackled} times as fast`],
  ],
});

const doublePart = (passive) => {
  const many = passive.clones > 1;
  return {
    id: 'double',
    name: passive.name,
    tag: passive.label,
    text: {
      standard: `Avoid any attack with a [[dash|dash/perfect]] or a [[guard|defend/guard]], and ${many ? `${passive.clones} doubles appear` : 'a double appears'}. Enemies attack ${many ? 'them' : 'it'} instead of you. A double fights beside you, cannot be hurt, and stuns those near it when it goes.`,
      simple: 'Dodge or guard, and a double appears. Enemies attack it, not you.',
    },
    secret: { chapter: 'double', book: DAGGER_NOTES_TEXT.name, text: { standard: 'Everyone falls for it: bosses, and even Zen.', simple: 'It fools everyone, even Zen.' } },
    notes: ['A blue attack is never stopped by it.', 'After your [[Black Bolt|heavy/bolt]], each double strikes through your target too.'],
    rows: [
      ['Doubles', passive.clones, { from: 'passive.clones' }],
      ['Stays', seconds(passive.lasts)],
      ['Comes again after', seconds(passive.rest)],
      ['Cuts', `${percent(passive.share)} every ${seconds(passive.every)}`],
      ['Draws enemies within', pixels(passive.reach)],
      ['Black Bolt', `${percent(passive.echo.share)} of yours`],
      ['Stun at the end', seconds(passive.vanish.stun)],
      ['Stun area', pixels(passive.vanish.radius)],
      ['Same enemy again after', seconds(passive.vanish.rest)],
    ],
  };
};

const EXTRA_PARTS = {
  liveWire: (extra) => ({
    id: 'wire',
    tag: 'Speed',
    text: {
      standard: 'Outside a fight, [[dash|dash/dash]] and keep holding. Lightning strikes you, and you run far faster, straight through enemies. They cannot see you, not even when you stand still, and for a moment after it ends.',
      simple: 'No fight? Hold dash. You run very fast, and enemies cannot see you.',
    },
    notes: ['Bosses and enemies sent after you still see you.', 'A hit you give or take, a stun, a charge or the ultimate ends it.', 'After it, both dashes rest.'],
    rows: [
      ['Hold', seconds(extra.hold)],
      ['Lasts', seconds(extra.lasts)],
      ['Speed', `+${WholeNumber.text(extra.bonus)} px/s`],
      ['Unseen after', seconds(extra.unseen)],
    ],
  }),
  neverThere: (extra) => ({
    id: 'never',
    tag: 'Confusion',
    text: {
      standard: 'You circle your target so fast that it loses you. From the second [[cut|attack/string]] in a row on, white attacks miss you.',
      simple: 'Keep cutting, and white attacks miss you.',
    },
    notes: ['Red, gold and blue attacks still hit.'],
    rows: [
      ['Works on', 'White'],
      ['After your last cut', seconds(extra.lasts)],
      ['Same boss again after', seconds(extra.bossRest)],
    ],
  }),
  longChain: (extra) => ({
    id: 'chain',
    tag: 'Carry over',
    text: {
      standard: 'When the enemy on your [[Shackle|skill/shackle]] dies, the chain takes the nearest one and starts again with its full time. With nobody near, it waits a moment.',
      simple: 'When the chained enemy dies, the chain takes the next one.',
    },
    notes: ['Taking a new enemy deals no damage.'],
    rows: [
      ['Reach', pixels(extra.reach)],
      ['Waits', seconds(extra.wait)],
    ],
  }),
};

export const daggerPages = (kit) => {
  const { passive, skill, ultimate, extras } = kit;
  const doubleNote = passive && 'It calls a double from [[Second Shadow|passives/double]].';
  return [
    attackPage(kit),
    heavyPage(kit),
    dashPage({ ultimate, chargeLink: 'ultimate/nowhere', perfectNotes: [doubleNote], parts: [reelPart()] }),
    guardPage(kit),
    skill && skillPage(skill),
    ultimate && ultimatePage(ultimate),
    healPage(),
    {
      ...PASSIVES,
      parts: [currentPart(skill), passive && doublePart(passive), ...Object.entries(extras).filter(([id]) => EXTRA_PARTS[id]).map(([id, extra]) => ({ name: extra.name, ...EXTRA_PARTS[id](extra) }))],
    },
  ];
};
