import { WholeNumber } from '../../systems/WholeNumber.js';
import { CONFIG } from '../config.js';
import { AIM_TEXT } from '../targetLock.js';

export const percent = (value) => WholeNumber.percent(value);
export const seconds = (value) => `${value}s`;
export const pixels = (value) => `${value} px`;

export const PASSIVES = { slot: 'passives', label: 'Passives' };

export const dashPage = ({ ultimate, chargeLink = 'ultimate/charge', perfectNotes = [], parts = [] }) => {
  const { dash, feel } = CONFIG;
  return {
    slot: 'dash',
    label: 'Dash',
    parts: [
      {
        id: 'dash',
        name: 'Dash',
        text: {
          standard: 'Burst in the direction you move. Nothing can hit you during the first moments, and you pass through enemies. The first dash starts the cooldown, and when it ends both dashes are back.',
          simple: 'Move fast in one direction. Nothing can hit you for a moment.',
        },
        notes: ['A dash does not stop a [[heavy attack|heavy/charge]] you are charging.', 'Rocks stop you.'],
        rows: [
          ['Dashes', dash.charges],
          ['Cooldown for both', seconds(dash.cooldown)],
          ['Cannot be hit', seconds(dash.invincibility)],
          ['Distance', pixels(Math.round(dash.speed * dash.duration))],
        ],
      },
      {
        id: 'perfect',
        name: 'Perfect dodge',
        text: {
          standard: 'Dash in the last moment before a red or gold attack lands, and it counts as a perfect dodge. The attack must really have hit you: a dash far away from it gives nothing.',
          simple: 'Dash just before a red or gold attack hits you.',
        },
        notes: ['White attacks can be dodged too, but never count as perfect.', ...perfectNotes, ultimate && `It charges your [[ultimate|${chargeLink}]] by ${percent(CONFIG.ultimate.defenseCharge)}.`],
        rows: [
          ['Dash before the hit', `at most ${seconds(feel.dodgeWindow)}`],
          ['Works on', 'Red, gold'],
          ultimate && ['Ultimate charge', `+${percent(CONFIG.ultimate.defenseCharge)}`],
        ],
      },
      ...parts,
    ],
  };
};

export const healPage = () => {
  const { heal } = CONFIG;
  return {
    slot: 'heal',
    label: 'Heal',
    parts: [
      {
        id: 'heal',
        name: 'Heal',
        text: {
          standard: 'Restores HP little by little. You can move and attack meanwhile. Any damage you take stops the rest, and the cooldown does not come back.',
          simple: 'Get HP back slowly. Getting hurt stops it.',
        },
        notes: ['Cannot be used while you are stunned.'],
        rows: [
          ['Heals', `${percent(heal.totalFraction)} of max HP`],
          ['Over', seconds(heal.duration)],
          ['Cooldown', seconds(heal.cooldown)],
        ],
      },
    ],
  };
};

export const ultimateNotes = () => ['With nobody in reach, it does nothing and keeps its charge.', `Time stands still during it, and you cannot be hurt for ${seconds(CONFIG.ultimate.guardAfter)} after.`];

export const chargePart = ({ chargeHits, hits = 'normal hits', defense = 'Perfect dodge' }) => {
  const { defenseCharge, groupCharge } = CONFIG.ultimate;
  return {
    id: 'charge',
    name: 'Charge',
    text: {
      standard: 'The damage you deal charges it, whatever attack it comes from. One hit on many enemies charges it only a little more than on one. The ultimate itself charges nothing.',
      simple: 'Hit enemies to charge it.',
    },
    notes: ['It needs a full charge and no cooldown.'],
    rows: [
      ['Full after', `about ${Math.round(chargeHits)} ${hits}`],
      [defense, `+${percent(defenseCharge)}`],
      ['Extra enemies in a hit', `${percent(groupCharge.share)} each`],
    ],
  };
};

export const AIM_NOTE = AIM_TEXT.explain;

export const bossNote = (what) => `Bosses are ${what} for only ${percent(CONFIG.boss.controlShare)} of the time.`;

export const sneakNote = () => `Sleeping or eating enemies take ${percent(CONFIG.damage.sneakMultiplier - 1)} more.`;

export const heavyStun = () => ['Stun', seconds(CONFIG.combat.hitEffects.heavy.stagger)];

export const shotChargePart = ({ chargeTime, cooldown, heavyBaseMultiplier = CONFIG.heavyAttack.heavyBaseMultiplier, maxMultiplier = CONFIG.heavyAttack.maxMultiplier }, { notes = [], simple = 'Hold attack. The longer you hold, the harder it hits.' } = {}) => {
  const { stepDuration, heavyChargeMoveMultiplier } = CONFIG.heavyAttack;
  return {
    id: 'charge',
    name: 'Charging',
    text: {
      standard: 'Hold attack to charge. The damage grows in even steps until the charge is full, and you can hold it as long as you like. You walk slower meanwhile, but you can [[dash|dash/dash]] without losing the charge.',
      simple,
    },
    notes: ['A stun ends the charge, but does not use up the cooldown.', 'The cooldown starts when you let go.', ...notes],
    rows: [
      ['Full charge', seconds(chargeTime), { from: 'heavy.chargeTime' }],
      [`Every ${seconds(stepDuration)}`, `+${percent(((maxMultiplier - heavyBaseMultiplier) * stepDuration) / chargeTime)}`],
      ['Move speed', percent(heavyChargeMoveMultiplier)],
      ['Cooldown', seconds(cooldown)],
    ],
  };
};

export const evadePage = ({ classDef: { skill }, ultimate }, notes = []) => ({
  slot: 'defend',
  label: 'Guard',
  parts: [
    {
      id: 'evade',
      name: 'Evade',
      text: {
        standard: 'If a gold attack lands just after you press this, it misses you. You slide aside, and time slows for every enemy and shot while you move and attack as fast as always. You get one [[dash|dash/dash]] back. If nothing lands, you only lose a moment.',
        simple: 'Use it just before a gold attack hits you. It misses, and enemies get slow.',
      },
      notes: ['Works on gold attacks only. Red, blue and white still hit.', 'Hold a direction to choose the side.', 'It deals no damage and does not stun the attacker.', ...notes],
      rows: [
        ['Press before the hit', `at most ${seconds(CONFIG.defend.window)}`],
        ['Enemies slow down to', percent(skill.slowFactor)],
        ['Slow lasts', seconds(skill.slowDuration)],
        ['Slide', pixels(skill.slide.distance)],
        ['Cannot be hurt after', seconds(skill.slide.invincibility)],
        ['Dashes back', CONFIG.combat.parryDashRefund],
        ultimate && ['Ultimate charge', `+${percent(CONFIG.ultimate.defenseCharge)}`],
      ],
    },
  ],
});
