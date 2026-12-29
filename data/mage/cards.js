import { WholeNumber } from '../../systems/WholeNumber.js';
import { CONFIG } from '../config.js';
import { ELEMENTS } from './elements.js';

const seconds = (value) => `${value}s`;
const pixels = (value) => `${value} px`;

const BOLTS = {
  arcane: { title: 'Page bolt', description: 'Mark your target with a bolt. Your heavy attack sets it off.' },
  fire: { title: 'Fire bolt', description: 'Burn your target. Your heavy attack makes it explode.' },
  water: { title: 'Water bolt', description: 'Soak and slow your target. Your heavy attack freezes it.' },
};
const STACKS = { arcane: 'Marks', fire: 'Burns', water: 'Soaks' };

const HEAVIES = {
  arcane: ({ maxMultiplier, perMark, radius }) => ({ title: 'Arcane Burst', description: 'Hold to charge, release to set off every mark at the cursor.', stats: [['Full charge', `${WholeNumber.percent(maxMultiplier)} in ${pixels(radius)}`], ['Each mark', `+${WholeNumber.percent(perMark)}`]] }),
  fire: ({ maxMultiplier, blastSelf, jumps, radius }) => ({ title: 'Lightning', description: 'Hold to charge, release to blow up burns at the cursor in a chain.', stats: [['Full charge', `${WholeNumber.percent(maxMultiplier)} in ${pixels(radius)}`], ['Each burn', `+${WholeNumber.percent(blastSelf)}`], ['Jumps', jumps]] }),
  water: ({ maxMultiplier, freezeTime, radius }) => ({ title: 'Ice', description: 'Hold to charge, release to freeze soaked enemies at the cursor.', stats: [['Full charge', `${WholeNumber.percent(maxMultiplier)} in ${pixels(radius)}`], ['Full freeze', seconds(freezeTime)]] }),
};

export const MAGE_CARDS = ({ attack, skill }) => ({
  attack: ({ element }) => ({ ...BOLTS[element], stats: [['Damage', WholeNumber.percent(ELEMENTS[element].bolt.multiplier)], ['Range', pixels(attack.bolt.range)], [STACKS[element], `${ELEMENTS[element].max} for ${seconds(ELEMENTS[element].time)}`]] }),
  heavy: (heavy) => {
    const { stats, ...card } = HEAVIES[heavy.element](heavy);
    return { ...card, stats: [...stats, ['Range', pixels(heavy.range)]] };
  },
  defend: {
    title: 'Blink',
    description: 'Jump away from a gold attack. Your heavy attack is ready at once.',
    stats: [['Window', seconds(CONFIG.defend.window)], ['Distance', pixels(skill.distance)], ['Stance', seconds(CONFIG.defend.stanceDuration)]],
  },
});
