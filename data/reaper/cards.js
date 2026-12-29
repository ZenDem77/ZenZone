import { WholeNumber } from '../../systems/WholeNumber.js';
import { CONFIG } from '../config.js';
import { SCYTHE_HOOK } from './combat.js';

export const REAPER_CARDS = ({ attack }) => ({
  attack: { title: 'Scythe', description: 'Wide swings. The third costs a little HP.', stats: [['Damage', WholeNumber.percent(attack.cuts[0].multiplier)], ['Reach', `${attack.cuts[0].reach} px`]] },
  heavy: ({ phases }) => ({ description: 'Hold to charge, release to swing.', stats: [['Charge', `${phases[0].time}s`], ['Damage', WholeNumber.percent(phases[0].multiplier)], ['Reach', `${phases[0].reach} px`]] }),
  defend: { title: 'Hook', description: 'Catch a gold attack just before it lands.', stats: [['Window', `${CONFIG.defend.window}s`], ['Counter damage', WholeNumber.percent(SCYTHE_HOOK.multiplier)], ['Stance', `${CONFIG.defend.stanceDuration}s`]] },
});
