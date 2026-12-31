import { CONFIG } from '../config.js';
import { KATANA_PARRY } from '../katana/combat.js';
import { MOON } from '../katana/moon.js';
import { PASSIVES, chargePart, dashPage, healPage, heavyStun, percent, pixels, seconds, sneakNote, ultimateNotes } from './common.js';

const { gains, losses, phases: moonPhases, points: fullMoon } = MOON;

const light = (amount) => `+${amount} light`;
const arc = (degrees) => (degrees >= 360 ? 'All around you' : `${degrees}°`);

const attackPage = ({ classDef: { attack }, attackSpeed }) => {
  const { cuts, lunge, others, restart, step } = attack;
  return {
    slot: 'attack',
    label: 'Attack',
    parts: [
      {
        id: 'cuts',
        name: 'Four cuts',
        text: {
          standard: 'Each attack carries on from the last one. Cuts one to three hit everyone in front of you, and the fourth turns all the way around. Cuts three and four put light into your [[moon|passives/moon]] when they hit.',
          simple: 'Attack four times. Cuts three and four fill your [[moon|passives/moon]].',
        },
        notes: ['Wait too long and you start again at one. A [[dash|dash/dash]] in between is fine.', 'Puts out one of the two marks of a blue attack.', sneakNote()],
        rows: [
          ['Cuts 1, 2, 3', `${percent(cuts[0].multiplier)} each`],
          ['Cut 4', percent(cuts[3].multiplier)],
          ['One every', seconds(attackSpeed)],
          ['Reach', `${pixels(cuts[0].reach)}, ${arc(cuts[0].arcDegrees)}`],
          ['Reach, cut 4', `${pixels(cuts[3].reach)}, all around`],
          ['Other enemies', percent(others)],
          ['Cut 3, cut 4', `${light(gains.cut3)} each`],
          ['Starts again after', seconds(restart)],
          ['Step', pixels(step.distance)],
        ],
      },
      {
        id: 'dashcut',
        name: 'Dash cut',
        text: {
          standard: 'After a [[perfect dodge|dash/perfect]], your next attack is a rush. You fly to the enemy in front of you and cut everyone there. The [[four cuts|attack/cuts]] go on where they were.',
          simple: 'Attack after a [[perfect dodge|dash/perfect]]. You fly to the enemy and cut.',
        },
        notes: ['Rocks stop the rush.', 'It does not fill the moon itself.', 'A [[parry|defend/parry]] or a [[Moon Draw|heavy/charge]] ends the chance.'],
        rows: [
          ['Damage', percent(lunge.multiplier)],
          ['Attack within', seconds(lunge.window)],
          ['Rush', `up to ${pixels(lunge.distance)}`],
          ['Reach', `${pixels(lunge.reach)}, ${arc(lunge.arcDegrees)}`],
          ['Other enemies', percent(others)],
          ['Cannot be hurt', seconds(lunge.invincibility)],
        ],
      },
    ],
  };
};

const DRAWS = [
  {
    id: 'none',
    name: 'No moon',
    text: {
      standard: 'Without a crescent you make a plain cut in front of you. It counts as a normal hit, but still breaks a blue attack.',
      simple: 'A small cut without light. It still breaks blue.',
    },
    notes: ['It does not stun and does not push.', 'Light below a crescent is kept.'],
  },
  {
    id: 'crescent',
    name: 'Crescent',
    text: {
      standard: 'Spend a crescent on a wide cut in front of you. Everyone it hits is stunned and pushed away.',
      simple: 'A wide cut in front of you. It stuns.',
    },
  },
  {
    id: 'half',
    name: 'Half moon',
    text: {
      standard: 'Spend a half moon on a cut that reaches far and also hits enemies at your sides. Everyone it hits is stunned and pushed away.',
      simple: 'A big cut that reaches far. It stuns.',
    },
  },
  {
    id: 'full',
    name: 'Full moon',
    text: {
      standard: 'Spend the whole moon on your widest cut. It reaches much of the screen and hits almost everyone around you. Everyone it hits is stunned and pushed away.',
      simple: 'Your biggest cut. It reaches very far and stuns.',
    },
  },
];

const drawPart = (index, { heavy: { phases, maxMultiplier, push }, classDef: { attack } }) => {
  const { time, multiplier, reach, arcDegrees, recovery } = phases[index];
  const last = index === phases.length - 1;
  return {
    notes: ['Breaks a blue attack at once.', 'Your target takes full damage, the others less.', 'You can also let go here while your moon is brighter. The rest of the light stays.'].slice(0, last ? 2 : 3),
    ...DRAWS[index],
    rows: [
      ['Damage', percent(last ? maxMultiplier : multiplier), last ? { from: 'heavy.maxMultiplier' } : {}],
      ['Other enemies', `${percent(attack.others)} of it`],
      ['Hold for', seconds(time)],
      ['Light spent', index === 0 ? 'None' : moonPhases[index].points],
      ['Reach', `${pixels(reach)}, ${arc(arcDegrees)}`],
      index > 0 && heavyStun(),
      index > 0 && ['Push', pixels(push.distance * index)],
      ['Next attack after', seconds(recovery)],
    ],
  };
};

const heavyPage = (kit) => ({
  slot: 'heavy',
  label: 'Heavy',
  parts: [
    {
      id: 'charge',
      name: 'Moon Draw',
      text: {
        standard: 'Hold attack and let go. While you hold, the cut grows step by step, as far as your [[moon|passives/moon]] allows: [[crescent|heavy/crescent]], [[half|heavy/half]], then [[full|heavy/full]]. Letting go spends the light you reached.',
        simple: 'Hold attack, then let go. A bigger [[moon|passives/moon]] makes a bigger cut.',
      },
      notes: ['The light is spent even when you hit nobody.', 'A [[dash|dash/dash]] keeps the charge. A stun ends it.', kit.extras.petal && 'While you charge, [[petals|passives/petal]] dodge for you.', kit.skill && 'A hit can give back a use of [[Flicker|skill/uses]].'],
      rows: [
        ...DRAWS.slice(1).map(({ name }, index) => [name, `${seconds(kit.heavy.phases[index + 1].time)} hold`]),
        ['Move speed', percent(kit.heavy.moveShare)],
        ['Cooldown', 'None'],
      ],
    },
    ...DRAWS.map((draw, index) => drawPart(index, kit)),
  ],
});

const guardPage = ({ ultimate, passive }) => {
  const { perfect, multiplier, invincibility, stun, pass } = KATANA_PARRY;
  const rows = (kind, amount) => [
    ['Damage', percent(multiplier)],
    ['Stun', seconds(stun[kind])],
    ['Moon', light(amount)],
    ['Dashes back', CONFIG.combat.parryDashRefund],
    ['Cannot be hurt after', seconds(invincibility)],
    ultimate && ['Ultimate charge', `+${percent(CONFIG.ultimate.defenseCharge)}`],
  ];
  return {
    slot: 'defend',
    label: 'Guard',
    parts: [
      {
        id: 'parry',
        name: 'Parry',
        text: {
          standard: 'If a gold attack lands just after you press this, you cut through the attacker, stun it and end up behind it. Your [[moon|passives/moon]] gets light, and you get one [[dash|dash/dash]] back. If nothing lands, you only lose a moment.',
          simple: 'Use it just before a gold attack hits you. You cut through the enemy.',
        },
        notes: ['Works on gold attacks only. Red, blue and white still hit.', 'You cannot attack or dash while the guard is up.', 'A gold shot is cut in two, and whoever fired it is stunned.', passive && 'It adds a thread to [[Unbroken|passives/unbroken]].'],
        rows: [['Press before the hit', `at most ${seconds(CONFIG.defend.window)}`], ...rows('normal', gains.parry), ['Passes through', `up to ${pixels(pass.most)}`]],
      },
      {
        id: 'perfect',
        name: 'Perfect parry',
        text: {
          standard: 'The same [[parry|defend/parry]], pressed in the very last moment. It hits just as hard, but the attacker is stunned for longer and your [[moon|passives/moon]] gets twice the light.',
          simple: 'Press at the very last moment. More light, longer stun.',
        },
        notes: ['Slowed attackers give you more time for it.', passive && 'It adds one thread to [[Unbroken|passives/unbroken]], like any parry.'],
        rows: [['Press before the hit', `at most ${seconds(perfect)}`], ...rows('perfect', gains.perfect)],
      },
    ],
  };
};

const skillPage = ({ name, distance, width, multiplier, others, invincibility, cooldown, slip, chain }) => ({
  slot: 'skill',
  label: 'Skill',
  parts: [
    {
      id: 'flicker',
      name,
      text: {
        standard: 'Vanish and appear farther ahead, right behind your target if it is in reach. Everyone on the way is cut. If you hit someone, your [[moon|passives/moon]] gets light. If you pass through an attack, it becomes a [[slip|skill/slip]].',
        simple: 'Jump through enemies and cut them. It fills your [[moon|passives/moon]].',
      },
      notes: ['Breaks a blue attack at once.', 'Rocks stop you.', 'It does not stun.', 'It keeps a [[Moon Draw|heavy/charge]] you are charging.'],
      rows: [
        ['Damage', percent(multiplier), { from: 'skill.multiplier' }],
        ['Other enemies', `${percent(others)} of it`],
        ['Range', pixels(distance), { from: 'skill.distance' }],
        ['Width', pixels(width)],
        ['Moon', light(gains.flicker)],
        ['Cannot be hurt', seconds(invincibility)],
        ['Cooldown', seconds(cooldown)],
      ],
    },
    {
      id: 'slip',
      name: 'Slip',
      text: {
        standard: 'Flicker through a red or gold attack as it lands. Everyone you cut is cut again, and you may use Flicker [[more often|skill/uses]]. It also counts as a [[perfect dodge|dash/perfect]]. Hitting a boss that collapsed from a full break bar does the same.',
        simple: 'Flicker through red or gold. It cuts twice, and you can use it again.',
      },
      notes: ['The light of the hit and the light of the dodge add up.', 'It adds a thread to [[Unbroken|passives/unbroken]].', 'Other stuns of a boss do not count.'],
      rows: [
        ['Second cut', percent(multiplier * (slip - 1)), { from: 'skill.multiplier' }],
        ['Both cuts', percent(multiplier * slip), { from: 'skill.multiplier' }],
        ['Moon for the slip', light(gains.dodge)],
        ['Extra uses', chain.uses],
      ],
    },
    {
      id: 'uses',
      name: 'Extra uses',
      text: {
        standard: 'After a [[slip|skill/slip]] you can use Flicker again for a short time. After the first extra use, hit with any [[Moon Draw|heavy/charge]]: it gives that use back and adds a little time.',
        simple: 'After a slip, use Flicker again. A [[Moon Draw|heavy/charge]] that hits gives one use back.',
      },
      notes: ['The Moon Draw gives a use back only once.', 'Slipping again with an extra use is a perfect dodge, but adds no second cut and no uses.', 'The cooldown starts after the last use, or when the time is over.'],
      rows: [
        ['Extra uses', chain.uses],
        ['With a Moon Draw', chain.uses + 1],
        ['Time', seconds(chain.window)],
        ['Moon Draw adds', seconds(chain.added)],
        ['Damage each', percent(multiplier), { from: 'skill.multiplier' }],
        ['Moon each', light(gains.flicker)],
      ],
    },
  ],
});

const ultimatePage = (ultimate) => ({
  slot: 'ultimate',
  label: 'Ultimate',
  parts: [
    {
      id: 'night',
      name: ultimate.name,
      text: {
        standard: 'One draw in the dark. Everyone around you is hit at the same time for full damage, and when the light returns, your [[moon|passives/moon]] is full.',
        simple: 'One draw cuts everyone around you. Then your [[moon|passives/moon]] is full.',
      },
      notes: ultimateNotes(),
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Around you', pixels(ultimate.radius)],
        ['Moon after', 'Full'],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
    chargePart({ ...ultimate, defense: 'Parry, perfect dodge' }),
  ],
});

const moonPart = ({ skill, ultimate }) => ({
  id: 'moon',
  name: 'The moon',
  tag: 'Your light',
  text: {
    standard: 'It hangs beside you and fills with light when you hit, dodge and parry. [[Moon Draw|heavy/charge]] spends it. Red hits take some of the light, gold hits take all of it.',
    simple: 'Fill it by hitting, dodging and parrying. [[Moon Draw|heavy/charge]] uses it.',
  },
  notes: ['It never fades with time.', 'White and blue hits do not touch it.', 'One cut gives its light once, however many enemies it hits.', ultimate && '[[Moonless Night|ultimate/night]] fills it completely.'],
  rows: [
    ['Crescent, half, full', moonPhases.slice(1).map(({ points }) => points).join(', ')],
    ['Cut 3, cut 4', `+${gains.cut3} each`],
    ['Perfect dodge', `+${gains.dodge}`],
    ['Parry', `+${gains.parry}`],
    ['Perfect parry', `+${gains.perfect}`],
    skill && ['Flicker that hits', `+${gains.flicker}`],
    ['Red hit', `-${losses.red}`],
    ['Gold hit', losses.gold >= fullMoon ? 'All of it' : `-${losses.gold}`],
  ],
});

const unbrokenPart = ({ name, label, share, most, lasts, lostRed, lostGold }) => ({
  id: 'unbroken',
  name,
  tag: label,
  text: {
    standard: 'Every [[perfect dodge|dash/perfect]] and every [[parry|defend/parry]] ties a thread of light to your katana. Each thread makes everything you do hit harder. A new one starts the time again for all of them.',
    simple: 'Dodge and parry in time to hit harder.',
  },
  notes: ['White and blue hits take no threads.', 'A plain parry counts as much as a perfect one.'],
  rows: [
    ['Each thread', `+${percent(share)} damage`, { from: 'passive.share' }],
    [`With ${most} threads`, `+${percent(share * most)} damage`, { from: 'passive.share' }],
    ['Last', seconds(lasts)],
    ['Red hit', `-${lostRed} thread`],
    ['Gold hit', `-${lostGold} threads`],
  ],
});

const zanshinPart = ({ name, label, lead }) => ({
  id: 'zanshin',
  name,
  tag: label,
  text: {
    standard: 'You feel an attack before it starts. A line of light runs from your sheath to the enemy, and it glints in the color of the attack: red, gold, blue, or faint white for a normal one. A feint never glints.',
    simple: 'Enemies glint before they attack. No glint means they are pretending.',
  },
  notes: ['It shows one enemy at a time. If two start together, it is the one you face.', 'The warning itself stays as long as always.', 'It works on bosses too, but not on the skills and the ultimate of Zen.'],
  rows: [['Before the attack', seconds(lead)]],
});

const unseenPart = ({ name, label, reach }) => ({
  id: 'unseen',
  name,
  tag: label,
  text: {
    standard: 'Enemies do not notice you, however close you are, until you strike. Then the one you hit and everyone near it join the fight.',
    simple: 'Enemies do not see you until you attack.',
  },
  notes: ['Works in dungeons too.', 'Bosses, some quest enemies and a Legend you called still come for you.', 'Enemies that walked all the way home forget you again.'],
  rows: [['Joins the fight', `within ${pixels(reach)}`]],
});

const petalPart = ({ name, label, most, step }) => ({
  id: 'petal',
  name,
  tag: label,
  text: {
    standard: 'Two petals float beside you while you charge a [[Moon Draw|heavy/charge]]. Each one lets a white, red or gold hit pass: you slip aside, take no damage and keep the charge.',
    simple: 'While you charge, you dodge hits by yourself.',
  },
  notes: ['Every new charge brings new petals.', 'Blue attacks still hit, and so does the ultimate of Zen.', 'It is not a perfect dodge: no light and no thread.'],
  rows: [
    ['Hits per charge', `${most} at most`],
    ['Slip', pixels(step.distance)],
  ],
});

export const katanaPages = (kit) => {
  const { passive, skill, ultimate, extras } = kit;
  return [
    attackPage(kit),
    heavyPage(kit),
    dashPage({
      ultimate,
      perfectNotes: [`It fills your [[moon|passives/moon]] by ${gains.dodge}, and your next attack is a [[dash cut|attack/dashcut]].`, passive && 'It adds a thread to [[Unbroken|passives/unbroken]].'],
    }),
    guardPage(kit),
    skill && skillPage(skill),
    ultimate && ultimatePage(ultimate),
    healPage(),
    {
      ...PASSIVES,
      parts: [
        moonPart(kit),
        passive && unbrokenPart(passive),
        extras.zanshin && zanshinPart(extras.zanshin),
        extras.unseen && unseenPart(extras.unseen),
        extras.petal && petalPart(extras.petal),
      ],
    },
  ];
};
