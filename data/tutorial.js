import { CONFIG } from './config.js';

const { dash, classSkills, combat, damage, feel, tutorial } = CONFIG;
const melee = classSkills.melee;
const ranged = classSkills.ranged;
const { goals } = tutorial;

export const TUTORIAL_LESSONS = [
  {
    id: 'move',
    title: 'Movement',
    classId: 'melee',
    trainer: null,
    goal: 'distance',
    target: goals.distance,
    instruction: 'Walk around the arena with W A S D.',
    info: [
      'Move with W A S D. Each class has its own movement speed, and points in Movement Speed make you faster.',
      'Walls and the arena edge block you, and you cannot walk through enemies.',
    ],
  },
  {
    id: 'attack',
    title: 'Attacking',
    classId: 'melee',
    trainer: 'dummy',
    goal: 'hits',
    target: goals.hits,
    instruction: 'Hold left mouse and hit the training dummy.',
    info: [
      'Hold left mouse to attack toward the cursor, once per attack-speed interval. Melee swings a sword across the area in front of you; Ranged draws the bow and looses an arrow toward the cursor.',
      `Every hit you land heals you ${combat.healPerHit} HP.`,
    ],
  },
  {
    id: 'dash',
    title: 'Dash',
    classId: 'melee',
    trainer: null,
    goal: 'dashes',
    target: goals.dashes,
    instruction: 'Press right mouse to dash.',
    info: [
      'Right mouse dashes in the direction you are moving, or toward the cursor if you are standing still.',
      `You have ${dash.charges} dash charges. Using one starts a ${dash.cooldown}s cooldown that refills both charges at once. The dots at the bottom right show your charges.`,
      `A dash makes you invincible for ${dash.invincibility}s, and you pass through enemies while dashing.`,
    ],
  },
  {
    id: 'dodge',
    title: 'Perfect Dodge',
    classId: 'melee',
    trainer: 'dodge',
    goal: 'perfectDodges',
    target: goals.perfectDodges,
    instruction: 'Dash just before the red or gold ring closes.',
    info: [
      `Normal attacks give no warning. Red and gold attacks show a ring in their color that shrinks onto the enemy (or the projectile) over ${combat.flashDuration}s and closes exactly when the hit lands.`,
      `A red hit staggers you for ${combat.hitEffects.red.stagger}s. A gold hit deals ${damage.multipliers.gold}x damage, staggers you for ${combat.hitEffects.gold.stagger}s and knocks you back. While staggered you cannot move, attack or dash.`,
      `Dash within the last ${feel.dodgeWindow}s before a red or gold attack lands, through it or out of its way, and you avoid it with a Perfect dodge.`,
      'Tip: dash when the ring has almost closed.',
    ],
  },
  {
    id: 'parry',
    title: 'Parry (Melee)',
    classId: 'melee',
    trainer: 'parry',
    goal: 'defends',
    target: goals.parries,
    instruction: 'Press Space as a gold attack is about to land.',
    info: [
      `Space raises your guard for ${melee.activeDuration}s. Parry only works on gold attacks.`,
      `If a gold attack lands while your guard is up, you take no damage, strike the attacker for ${damage.multipliers.parry}x your damage, stagger it for ${combat.parryEnemyStagger}s and refill ${combat.parryDashRefund} dash charge. Time freezes for a moment, then slows briefly.`,
      `If no gold attack lands within those ${melee.activeDuration}s, you Whiff and cannot attack, dash or use Space for ${melee.whiffRecovery}s. Space does nothing against red attacks, so dash those instead.`,
      'Tip: press Space when the gold ring is about halfway closed.',
    ],
  },
  {
    id: 'evade',
    title: 'Evade (Ranged)',
    classId: 'ranged',
    trainer: 'evade',
    goal: 'defends',
    target: goals.evades,
    instruction: 'Press Space as a gold attack is about to land.',
    info: [
      `You are now playing Ranged. Space readies an evade for ${ranged.activeDuration}s. Evade only works on gold attacks.`,
      `If a gold attack lands during that time, you take no damage, refill ${combat.parryDashRefund} dash charge, and enemies and their projectiles slow to ${Math.round(ranged.slowFactor * 100)}% speed for ${ranged.slowDuration}s while you keep full speed.`,
      `Evade has a ${ranged.cooldown}s cooldown. If no gold attack lands in time, you Whiff and cannot attack, dash or use Space for ${ranged.whiffRecovery}s.`,
      'Tip: press Space when the gold ring is about halfway closed.',
    ],
  },
];

export const TUTORIAL_COMPLETE = {
  title: 'Tutorial Complete',
  info: [
    'You know how to move, attack, dash, perfect dodge, parry and evade.',
    'Dash through red attacks, and parry or evade gold ones. Only one walks out.',
  ],
};
