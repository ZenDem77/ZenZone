import { CONFIG } from '../config.js';
import { AIM_NOTE, PASSIVES, chargePart, dashPage, evadePage, healPage, heavyStun, percent, pixels, seconds, shotChargePart, sneakNote, ultimateNotes } from './common.js';

const attackPage = ({ classDef: { attack }, attackSpeed, stages }) => {
  const [first] = stages;
  return {
    slot: 'attack',
    label: 'Attack',
    parts: [
      {
        id: 'arrow',
        name: 'Bow shot',
        text: {
          standard: 'Draw your bow and fire an arrow at your target. It hits the first enemy in its way for full damage. Hold the button to keep shooting while the [[heavy attack|heavy/charge]] rests.',
          simple: 'Shoot an arrow. It hits the first enemy in its way.',
        },
        notes: ['Rocks stop the arrow.', 'A dash cancels the draw, and you can shoot again at once.', 'Puts out one of the two marks of a blue attack.', first?.id === 'windrunner' && 'With [[the wind|skill/wind]] of Gale Step it flies through an enemy.', sneakNote()],
        rows: [
          ['Damage', percent(CONFIG.damage.multipliers.normal)],
          ['One arrow every', seconds(attackSpeed)],
          ['Range', pixels(attack.arrow.arrowMaxRange)],
          ['Targets', 'The first in its way'],
        ],
      },
    ],
  };
};

const heavyPage = ({ classDef, heavy }) => {
  const { arrow, recoil } = classDef.heavy;
  return {
    slot: 'heavy',
    label: 'Heavy',
    parts: [
      shotChargePart(heavy),
      {
        id: 'pierce',
        name: 'Heavy arrow',
        text: {
          standard: 'Let go to fire one big arrow. It flies through every enemy on its way and hits each of them once, all for the same damage. They are stunned and pushed away.',
          simple: 'Let go to fire a big arrow through all enemies.',
        },
        notes: ['Breaks a blue attack at once.', 'Rocks stop the arrow.', 'The longer the charge, the bigger the arrow.', 'Clever enemies may step aside.'],
        rows: [
          ['Damage at full charge', percent(CONFIG.heavyAttack.maxMultiplier)],
          ['Range', pixels(heavy.range), { from: 'heavy.range' }],
          ['Width at full charge', pixels(Math.round(classDef.attack.arrow.radius * arrow.maxScale * 2))],
          heavyStun(),
          ['Push', pixels(arrow.hit.knockback.distance)],
          ['Pushes you back', `up to ${pixels(recoil.distance)}`],
        ],
      },
    ],
  };
};

const SKILLS = {
  deadeye: (skill) => [
    {
      id: 'rain',
      name: skill.name,
      text: {
        standard: 'Arrows rain on one spot. Everyone inside is hit again and again and walks slower. The rain stays where you put it, and you can move and shoot meanwhile.',
        simple: 'Arrows rain on one spot. Enemies inside get slow.',
      },
      notes: [AIM_NOTE, 'Breaks a blue attack at once.', 'Slows bosses only half as much.', 'Enemies can walk out of it.', 'Does not stun.'],
      rows: [
        ['Damage in total', percent(skill.totalMultiplier)],
        ['Each hit', `${percent((skill.totalMultiplier * skill.interval) / skill.duration)} every ${seconds(skill.interval)}`],
        ['Lasts', seconds(skill.duration)],
        ['Slow', percent(skill.slow), { from: 'skill.slow' }],
        ['Slow after leaving', seconds(skill.slowLinger)],
        ['Area', pixels(skill.radius), { from: 'skill.radius' }],
        ['Range', pixels(skill.castRange)],
        ['Cooldown', seconds(skill.cooldown)],
      ],
    },
  ],
  tempest: (skill) => [
    {
      id: 'step',
      name: skill.name,
      text: {
        standard: 'Jump with the wind in the direction you move, straight through enemies. All your [[dashes|dash/dash]] are back at once, and [[the wind|skill/wind]] stays with you for a while.',
        simple: 'Jump far with the wind. You get your dashes back.',
      },
      notes: ['Rocks stop you.', 'If you stand still, you jump toward your target.', 'It deals no damage.'],
      rows: [
        ['Distance', pixels(skill.distance)],
        ['Cannot be hurt', seconds(skill.invincibility)],
        ['Dashes back', 'All'],
        ['Cooldown', seconds(skill.cooldown), { from: 'skill.cooldown' }],
      ],
    },
    {
      id: 'wind',
      name: 'The wind',
      text: {
        standard: 'After the jump you run faster, and your [[arrows|attack/arrow]] fly through an enemy and hit the next one more weakly. [[Charging|heavy/charge]] does not slow you down.',
        simple: 'You run faster, and your arrows fly through an enemy.',
      },
      notes: ['The heavy arrow flies through everyone anyway.'],
      rows: [
        ['Lasts', seconds(skill.duration), { from: 'skill.duration' }],
        ['Move speed', `+${percent(skill.speedBonus)}`],
        ['Flies through', `${skill.pierce} enemy`],
        ['Next one takes', percent(skill.pierceDamage)],
      ],
    },
  ],
};

const ULTIMATES = {
  astralHunter: (ultimate) => [
    {
      id: 'star',
      name: ultimate.name,
      text: {
        standard: 'Fire one huge arrow straight ahead. Everyone in its lane is hit at the same time for full damage, and whoever is left takes more damage from you for a while.',
        simple: 'Fire a giant arrow through everyone. Enemies left are hurt more after it.',
      },
      notes: [AIM_NOTE, ...ultimateNotes(), 'Rocks do not stop it.', 'On bosses the extra damage is half.'],
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Length', pixels(ultimate.length)],
        ['Width', pixels(ultimate.width)],
        ['Then they take', `+${percent(ultimate.vulnerable)}`],
        ['For', seconds(ultimate.duration)],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
  ],
  stormlord: (ultimate) => [
    {
      id: 'storm',
      name: ultimate.name,
      text: {
        standard: 'Wind pulls everyone around your target together, then cuts them all for full damage. After it, you run faster for a while.',
        simple: 'Wind pulls enemies together and cuts them. Then you run faster.',
      },
      notes: [AIM_NOTE, ...ultimateNotes(), 'Bosses are hit, but not pulled.', 'The speed adds to [[the wind|skill/wind]] of Gale Step.'],
      rows: [
        ['Damage', percent(ultimate.multiplier)],
        ['Area', pixels(ultimate.radius)],
        ['Range', pixels(ultimate.castRange)],
        ['Move speed after', `+${percent(ultimate.speedBonus)}`],
        ['For', seconds(ultimate.duration)],
        ['Cooldown', seconds(ultimate.cooldown)],
      ],
    },
  ],
};

const PASSIVE_PARTS = {
  marksman: (passive) => ({
    id: 'far',
    name: passive.name,
    tag: passive.label,
    text: {
      standard: 'Your arrows hurt more when they hit an enemy far away. The distance counts from where you fired, not from where you stand when it lands.',
      simple: 'Hit enemies from far away to hurt them more.',
    },
    notes: ['Counts for [[normal|attack/arrow]] and [[heavy arrows|heavy/pierce]], not for the skill or the ultimate.', 'A small ring on the enemy shows that it worked.'],
    rows: [
      ['Damage', `+${percent(passive.bonus)}`, { from: 'passive.bonus' }],
      ['Farther than', pixels(passive.distance)],
    ],
  }),
  windrunner: (passive, { classDef }) => ({
    id: 'draw',
    name: passive.name,
    tag: passive.label,
    text: {
      standard: `The wind draws your bow for you, so you [[shoot|attack/arrow]] much faster.${passive.moveSpeedBonus ? ' You also run faster, all the time.' : ''}`,
      simple: `You shoot much faster.${passive.moveSpeedBonus ? ' You run faster too.' : ''}`,
    },
    notes: ['Each arrow hits as hard as before.', 'The heavy attack does not get faster.'],
    rows: [
      ['One arrow every', seconds(passive.attackSpeed)],
      ['Before', seconds(classDef.stats.attackSpeed)],
      passive.moveSpeedBonus && ['Move speed', `+${percent(passive.moveSpeedBonus)}`, { from: 'passive.moveSpeedBonus' }],
    ],
  }),
};

export const rangedPages = (kit) => {
  const { stages, passive, skill, ultimate } = kit;
  const [first, second, third] = stages;
  return [
    attackPage(kit),
    heavyPage(kit),
    dashPage({ ultimate }),
    evadePage(kit),
    skill && { slot: 'skill', label: 'Skill', parts: SKILLS[second.id](skill) },
    ultimate && { slot: 'ultimate', label: 'Ultimate', parts: [...ULTIMATES[third.id](ultimate), chargePart({ ...ultimate, hits: 'arrows', defense: 'Evade, perfect dodge' })] },
    healPage(),
    passive && { ...PASSIVES, parts: [PASSIVE_PARTS[first.id](passive, kit)] },
  ];
};
