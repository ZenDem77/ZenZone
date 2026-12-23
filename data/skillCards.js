import { CONFIG } from './config.js';
import { PathText } from '../ui/character/PathText.js';

const seconds = (value) => `${value}s`;
const pixels = (value) => `${value} px`;
const times = (value) => `x${value}`;

export function skillCards(player, simple = false) {
  const { classDef, pathSkill, ultimate } = player;
  const melee = classDef.id === 'melee';
  const { dash, defend, damage, heavyAttack, classAttacks, classSkills, heal } = CONFIG;
  const heavy = player.heavy.settings;
  const evade = classSkills.ranged;
  return [
    {
      slot: 'attack',
      title: melee ? 'Sword swing' : 'Bow shot',
      cooldown: seconds(player.stat('attackSpeed')),
      description: melee ? 'Sweep your sword in an arc toward the cursor.' : 'Fire an arrow toward the cursor.',
      stats: melee
        ? [['Damage', times(damage.multipliers.normal)], ['Reach', pixels(classAttacks.melee.reach)], ['Arc', `${classAttacks.melee.arcDegrees}°`]]
        : [['Damage', times(damage.multipliers.normal)], ['Range', pixels(classAttacks.ranged.arrow.arrowMaxRange)]],
    },
    {
      slot: 'heavy',
      title: 'Heavy attack',
      description: melee ? 'Hold to charge, release to dash forward and strike.' : 'Hold to charge, release an arrow that pierces enemies.',
      cooldown: seconds(heavy.cooldown),
      stats: [
        ['Full charge', seconds(heavy.chargeTime)],
        ['Max damage', times(heavyAttack.maxMultiplier.toFixed(1))],
        [melee ? 'Dash range' : 'Range', pixels(heavy.range)],
      ],
    },
    {
      slot: 'dash',
      title: 'Dash',
      description: 'Burst in the direction you move. You cannot be hit for a moment.',
      cooldown: seconds(dash.cooldown),
      stats: [['Charges', dash.charges], ['Invincibility', seconds(dash.invincibility)]],
    },
    {
      slot: 'defend',
      title: melee ? 'Parry' : 'Evade',
      cooldown: 'None',
      description: melee ? 'Block a gold attack just before it lands to strike back.' : 'Slip past a gold attack just before it lands to slow time.',
      stats: melee
        ? [['Window', seconds(defend.window)], ['Counter damage', times(damage.multipliers.parry)], ['Stance', seconds(defend.stanceDuration)]]
        : [['Window', seconds(defend.window)], ['Enemy slow', `${Math.round((1 - evade.slowFactor) * 100)}% for ${seconds(evade.slowDuration)}`], ['Stance', seconds(defend.stanceDuration)]],
    },
    ...(pathSkill ? [{
      slot: 'skill',
      title: pathSkill.settings.name,
      cooldown: seconds(pathSkill.settings.cooldown),
      description: PathText.describe(pathSkill.settings, classDef, simple),
      stats: [],
    }] : []),
    ...(ultimate ? [{
      slot: 'ultimate',
      title: ultimate.settings.name,
      cooldown: seconds(ultimate.settings.cooldown),
      description: PathText.describe(ultimate.settings, classDef, simple),
      stats: [],
    }] : []),
    {
      slot: 'heal',
      title: 'Heal',
      cooldown: seconds(heal.cooldown),
      description: 'Restore health over a few seconds. Taking damage stops it.',
      stats: [['Heals', `${Math.round(heal.totalFraction * 100)}% max HP`], ['Duration', seconds(heal.duration)]],
    },
  ];
}
