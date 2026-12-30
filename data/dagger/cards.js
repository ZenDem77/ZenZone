import { WholeNumber } from '../../systems/WholeNumber.js';
import { CONFIG } from '../config.js';
import { DAGGER_GUARD } from './combat.js';

export const DAGGER_CARDS = ({ attack }) => ({
  attack: { title: 'Chain daggers', description: 'Four cuts around your target. The last one comes from behind.', stats: [['Damage', WholeNumber.percent(attack.cuts[0].multiplier)], ['Reach', `${attack.reach} px`]] },
  heavy: ({ phases }) => ({ description: 'Hold to charge, release to strike.', stats: [['Charge', `${phases[0].time}s`], ['Damage', WholeNumber.percent(phases[0].multiplier)], ['Reach', `${phases[0].reach} px`]] }),
  defend: { title: 'Chain Guard', description: 'Catch a gold attack just before it lands.', stats: [['Window', `${CONFIG.defend.window}s`], ['Stun', `${DAGGER_GUARD.stun}s`], ['Stance', `${CONFIG.defend.stanceDuration}s`]] },
});
