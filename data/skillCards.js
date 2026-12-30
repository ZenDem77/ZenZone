import { AIM_TEXT } from './targetLock.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { CONFIG } from './config.js';
import { BEASTS } from './beasts.js';
import { PathText } from '../ui/character/PathText.js';
import { MAGE_CARDS } from './mage/cards.js';
import { KATANA_CARDS } from './katana/cards.js';
import { REAPER_CARDS } from './reaper/cards.js';
import { DAGGER_CARDS } from './dagger/cards.js';
import { WholeNumber } from '../systems/WholeNumber.js';

const seconds = (value) => `${value}s`;
const pixels = (value) => `${value} px`;

const evade = ({ slowFactor, slowDuration }) => ({
  title: 'Evade',
  description: 'Slip past a gold attack just before it lands to slow time.',
  stats: [['Window', seconds(CONFIG.defend.window)], ['Enemy slow', `${Math.round((1 - slowFactor) * 100)}% for ${seconds(slowDuration)}`], ['Stance', seconds(CONFIG.defend.stanceDuration)]],
});

const heavyStats = (heavy, range) => [['Full charge', seconds(heavy.chargeTime)], ['Max damage', WholeNumber.percent(CONFIG.heavyAttack.maxMultiplier)], [range, pixels(heavy.range)]];

const CARDS = {
  katana: KATANA_CARDS,
  scythe: REAPER_CARDS,
  dagger: DAGGER_CARDS,
  mage: MAGE_CARDS,
  melee: ({ attack }) => ({
    attack: { title: 'Sword swing', description: 'Sweep your sword in an arc at your target.', stats: [['Damage', WholeNumber.percent(CONFIG.damage.multipliers.normal)], ['Reach', pixels(attack.reach)], ['Arc', `${attack.arcDegrees}°`]] },
    heavy: (heavy) => ({ description: 'Hold to charge, release to dash forward and strike.', stats: heavyStats(heavy, 'Dash range') }),
    defend: {
      title: 'Parry',
      description: 'Block a gold attack just before it lands to strike back.',
      stats: [['Window', seconds(CONFIG.defend.window)], ['Counter damage', WholeNumber.percent(CONFIG.damage.multipliers.parry)], ['Stance', seconds(CONFIG.defend.stanceDuration)]],
    },
  }),
  ranged: ({ attack, skill }) => ({
    attack: { title: 'Bow shot', description: 'Fire an arrow at your target.', stats: [['Damage', WholeNumber.percent(CONFIG.damage.multipliers.normal)], ['Range', pixels(attack.arrow.arrowMaxRange)]] },
    heavy: (heavy) => ({ description: 'Hold to charge, release a piercing arrow toward the cursor.', stats: heavyStats(heavy, 'Range') }),
    defend: evade(skill),
  }),
  summon: ({ attack, skill }) => ({
    attack: { title: 'Bell bolt', description: 'Fire a ringing bolt at your target. Your beasts attack whatever it hits.', stats: [['Damage', WholeNumber.percent(attack.bolt.multiplier)], ['Range', pixels(attack.bolt.range)]] },
    heavy: (heavy, guardian) => (guardian
      ? { title: 'Command', description: 'Hold to charge, release to send your bear to slam the cursor.', stats: [['Full charge', seconds(heavy.chargeTime)], ['Slam', `${WholeNumber.percent(heavy.maxMultiplier)} in ${pixels(heavy.radius)}`], ['Range', pixels(heavy.range)]] }
      : { title: 'Call', description: 'Hold, then release to call a wolf that pounces on the cursor.', stats: [['Pounce', `${WholeNumber.percent(heavy.maxMultiplier)} in ${pixels(heavy.radius)}`], ['Wolf', `${WholeNumber.percent(BEASTS.wolf.strike.multiplier)} for ${seconds(heavy.life.max)}`], ['Range', pixels(heavy.range)]] }),
    defend: evade(skill),
  }),
};

export function skillCards(player, simple = false) {
  const { classDef, pathSkill, ultimate } = player;
  const { dash, heal } = CONFIG;
  const cards = CARDS[classDef.id](classDef);
  const heavy = player.heavy.settings;
  const ability = (slot, source) => (source ? [{ slot, title: source.settings.name, cooldown: `${source.settings.cooldown > 0 ? seconds(source.settings.cooldown) : 'None'}${source.settings.aimed ? ` · ${TutorialText.pick(AIM_TEXT.card, simple)}` : ''}`, description: PathText.describe(source.settings, classDef, simple), stats: [] }] : []);
  return [
    { slot: 'attack', cooldown: seconds(player.stat('attackSpeed')), ...(typeof cards.attack === 'function' ? cards.attack(heavy) : cards.attack) },
    { slot: 'heavy', title: 'Heavy attack', cooldown: heavy.cooldown > 0 ? seconds(heavy.cooldown) : 'None', ...cards.heavy(heavy, Boolean(player.beasts?.guardian)) },
    {
      slot: 'dash',
      title: 'Dash',
      description: 'Burst in the direction you move. You cannot be hit for a moment.',
      cooldown: seconds(dash.cooldown),
      stats: [['Charges', dash.charges], ['Invincibility', seconds(dash.invincibility)]],
    },
    { slot: 'defend', cooldown: 'None', ...cards.defend },
    ...ability('skill', pathSkill),
    ...ability('ultimate', ultimate),
    {
      slot: 'heal',
      title: 'Heal',
      cooldown: seconds(heal.cooldown),
      description: 'Restore health over a few seconds. Taking damage stops it.',
      stats: [['Heals', `${Math.round(heal.totalFraction * 100)}% max HP`], ['Duration', seconds(heal.duration)]],
    },
  ];
}
