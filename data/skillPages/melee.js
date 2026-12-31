import { CONFIG } from '../config.js';
import { PASSIVES, bossNote, chargePart, dashPage, healPage, percent, pixels, seconds, ultimateNotes } from './common.js';

const attackPage = ({ classDef, attackSpeed }) => ({
  slot: 'attack',
  label: 'Attack',
  parts: [
    {
      id: 'swing',
      name: 'Sword swing',
      text: {
        standard: 'Sweep your sword through a wide arc in front of you. Everyone in it is hit once, as the blade passes, for full damage. Hold the button to keep swinging while the [[heavy attack|heavy/charge]] rests.',
        simple: 'Swing your sword. It hits everyone in front of you.',
      },
      notes: ['Does not stop enemies from attacking.', 'Puts out one of the two marks of a blue attack.', `Sleeping or eating enemies take ${percent(CONFIG.damage.sneakMultiplier - 1)} more.`],
      rows: [
        ['Damage', percent(CONFIG.damage.multipliers.normal)],
        ['One swing every', seconds(attackSpeed)],
        ['Reach', pixels(classDef.attack.reach)],
        ['Arc', `${classDef.attack.arcDegrees}°`],
        ['Targets', 'All in the arc'],
      ],
    },
  ],
});

const heavyPage = ({ classDef, heavy }) => {
  const { heavyAttack, combat } = CONFIG;
  return {
    slot: 'heavy',
    label: 'Heavy',
    parts: [
      {
        id: 'charge',
        name: 'Charging',
        text: {
          standard: 'Hold attack to charge. The damage grows in even steps until the charge is full, and you can hold it as long as you like. You walk slower meanwhile, but you can [[dash|dash/dash]] without losing the charge.',
          simple: 'Hold attack. The longer you hold, the harder it hits.',
        },
        notes: ['A stun ends the charge, but does not use up the cooldown.', 'The cooldown starts when you let go.'],
        rows: [
          ['Full charge', seconds(heavy.chargeTime)],
          [`Every ${seconds(heavyAttack.stepDuration)}`, `+${percent((heavyAttack.maxMultiplier * heavyAttack.stepDuration) / heavy.chargeTime)}`],
          ['Move speed', percent(heavyAttack.heavyChargeMoveMultiplier)],
          ['Cooldown', seconds(heavy.cooldown), { from: 'heavy.cooldown' }],
        ],
      },
      {
        id: 'strike',
        name: 'Dash and swing',
        text: {
          standard: `Let go to dash through everyone on the way, then swing in a half circle where you land. Each enemy is hit once, by the dash or by the swing, and is stunned and pushed away.${heavy.healShare ? ' If it hits, you heal, once per heavy attack.' : ''}`,
          simple: `Let go to dash through enemies and swing.${heavy.healShare ? ' If it hits, you heal.' : ''}`,
        },
        notes: ['Breaks a blue attack at once.', 'Rocks stop the dash.', 'Clever enemies may step aside.'],
        rows: [
          ['Damage at full charge', percent(heavyAttack.maxMultiplier)],
          ['Dash', `${heavy.minRange} to ${pixels(heavy.range)}`],
          ['Swing', `${heavy.swing.arcDegrees}°, ${pixels(classDef.attack.reach)}`],
          ['Stun', seconds(combat.hitEffects.heavy.stagger)],
          ['Push', pixels(classDef.heavy.dash.hit.knockback.distance)],
          heavy.healShare && ['Heals', `${percent(heavy.healShare)} of max HP`, { from: 'heavy.healShare' }],
        ],
      },
    ],
  };
};

const guardPage = ({ classDef, ultimate, passive }) => {
  const { defend, combat, damage } = CONFIG;
  return {
    slot: 'defend',
    label: 'Guard',
    parts: [
      {
        id: 'parry',
        name: 'Parry',
        text: {
          standard: 'Raise your sword for a moment. If a gold attack lands meanwhile, you block it, strike back and stun the attacker. You get one [[dash|dash/dash]] back. If nothing lands, you only lose that moment.',
          simple: 'Block a gold attack just before it hits you. You hit back.',
        },
        notes: ['Works on gold attacks only. Red, blue and white go through.', 'You cannot attack or dash while the sword is up.', passive?.swingMultiplier && 'It readies [[Oathguard|passives/oath]].'],
        rows: [
          ['Press before the hit', `at most ${seconds(defend.window)}`],
          ['Damage', percent(damage.multipliers.parry)],
          ['Stun', seconds(combat.parryEnemyStagger)],
          ['Dashes back', combat.parryDashRefund],
          ['Cannot be hurt after', seconds(classDef.skill.push.invincibility)],
          ultimate && ['Ultimate charge', `+${percent(CONFIG.ultimate.defenseCharge)}`],
        ],
      },
    ],
  };
};

const RAGE_AT = 0.5;

const SKILLS = {
  paladin: (skill) => [
    {
      id: 'shield',
      name: skill.name,
      text: {
        standard: 'Put up a shield that takes damage instead of your HP. A hit it fully absorbs does not stop your [[Heal|heal/heal]]. When it ends, it [[bursts|skill/burst]].',
        simple: 'A shield protects you. Then it bursts.',
      },
      notes: ['Red and gold hits still stun you or push you back.', 'If more damage comes than the shield holds, you take the rest.'],
      rows: [
        ['Shield', `${percent(skill.shieldShare)} of max HP`, { from: 'skill.shieldShare' }],
        ['Lasts', seconds(skill.duration)],
        ['Cooldown', seconds(skill.cooldown)],
      ],
    },
    {
      id: 'burst',
      name: 'Burst',
      text: {
        standard: 'When the shield breaks or its time runs out, it bursts and hits everyone around you. It does so every time, also when nothing hit the shield.',
        simple: 'When the shield ends, it hurts enemies near you.',
      },
      notes: ['Breaks a blue attack at once.', 'Does not stun.'],
      rows: [
        ['Damage', percent(skill.burstMultiplier), { from: 'skill.burstMultiplier' }],
        ['Around you', pixels(skill.burstRadius)],
      ],
    },
  ],
  berserker: (skill) => [
    {
      id: 'crack',
      name: skill.name,
      text: {
        standard: 'Slam your sword down and split the ground in a straight line ahead of you. The crack runs outward, and everyone it reaches is hit once and stunned.',
        simple: 'Crack the ground in front of you. It hurts and stuns enemies.',
      },
      notes: ['Breaks a blue attack at once.', 'Rocks stop the crack.', bossNote('stunned'), 'It ends a [[heavy attack|heavy/charge]] you are charging.'],
      rows: [
        ['Damage', percent(skill.multiplier)],
        ['Length', pixels(skill.length), { from: 'skill.length' }],
        ['Width', pixels(skill.width)],
        ['Stun', seconds(skill.stun), { from: 'skill.stun' }],
        ['Next attack after', seconds(skill.recovery)],
        ['Cooldown', seconds(skill.cooldown)],
      ],
    },
  ],
};

const ULTIMATES = {
  dawnbringer: (ultimate) => [
    {
      id: 'dawn',
      name: ultimate.name,
      text: {
        standard: 'A giant sword of light falls on your target. Everyone in the area is hit at the same time for full damage. It leaves a [[shield|ultimate/light]] on you.',
        simple: 'A giant sword falls on your enemies. You also get a shield.',
      },
      notes: ultimateNotes(),
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Area', pixels(ultimate.radius)],
        ['Range', pixels(ultimate.castRange)],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
    {
      id: 'light',
      name: 'Shield of light',
      text: {
        standard: 'The sword leaves a shield on you. It works beside [[Aegis|skill/shield]]: Aegis takes the damage first, then this one.',
        simple: 'You also get a big shield.',
      },
      notes: ['It does not burst when it ends.'],
      rows: [
        ['Shield', `${percent(ultimate.shieldShare)} of max HP`],
        ['Lasts', seconds(ultimate.duration)],
      ],
    },
  ],
  warbringer: (ultimate) => [
    {
      id: 'split',
      name: ultimate.name,
      text: {
        standard: 'Leap high, slam down and split the ground around you. Everyone in the area is hit at the same time for full damage, and whoever is left is stunned.',
        simple: 'Jump and smash the ground. It hurts and stuns everyone near you.',
      },
      notes: [...ultimateNotes(), bossNote('stunned')],
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Around you', pixels(ultimate.radius)],
        ['Stun', seconds(ultimate.stun)],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
  ],
};

const PASSIVE_PARTS = {
  knight: (passive) => ({
    id: 'oath',
    name: passive.name,
    text: {
      standard: 'You always take less damage. After a [[parry|defend/parry]] or a [[perfect dodge|dash/perfect]] your sword shines, and your next [[swing|attack/swing]] hits much harder. The swing uses it up, also when it misses.',
      simple: 'You take less damage. Parry or dodge, then swing for a big hit.',
    },
    notes: ['Only normal swings use it, not the heavy attack.', 'Another parry or perfect dodge starts the time again. It does not add up.'],
    rows: [
      ['Damage you take', `−${percent(1 - passive.damageTaken)}`],
      ['Next swing', percent(passive.swingMultiplier)],
      ['Time to use it', seconds(passive.window), { from: 'passive.window' }],
    ],
  }),
  barbarian: (passive) => ({
    id: 'rage',
    name: passive.name,
    text: {
      standard: 'The more HP you have lost, the more damage you deal. It grows evenly with every bit of HP you lose, until it is full. When you heal, it goes down again.',
      simple: 'The more hurt you are, the harder you hit.',
    },
    notes: ['It counts for everything you do: swings, the heavy attack, skill and ultimate.', 'You take the same damage as always.'],
    rows: [
      ['Most', `+${percent(passive.maxBonus)}`],
      ['Full at', `${percent(passive.fullAt)} HP or less`, { from: 'passive.fullAt' }],
      [`At ${percent(RAGE_AT)} HP`, `+${percent(passive.maxBonus * Math.min(1, (1 - RAGE_AT) / (1 - passive.fullAt)))}`, { from: 'passive.fullAt' }],
    ],
  }),
};

export const meleePages = (kit) => {
  const { stages, passive, skill, ultimate } = kit;
  const [first, second, third] = stages;
  return [
    attackPage(kit),
    heavyPage(kit),
    dashPage({ ultimate, perfectNotes: [passive?.swingMultiplier && 'It readies [[Oathguard|passives/oath]].'] }),
    guardPage(kit),
    skill && { slot: 'skill', label: 'Skill', parts: SKILLS[second.id](skill) },
    ultimate && { slot: 'ultimate', label: 'Ultimate', parts: [...ULTIMATES[third.id](ultimate), chargePart({ ...ultimate, hits: 'swings', defense: 'Parry, perfect dodge' })] },
    healPage(),
    passive && { ...PASSIVES, parts: [PASSIVE_PARTS[first.id](passive)] },
  ];
};
