import { CONFIG } from '../config.js';

export const KATANA_CARDS = ({ attack }) => ({
  attack: { title: 'Katana', description: 'Cut in a short chain at the marked enemy.', stats: [['Damage', `x${attack.cuts[0].multiplier}`], ['Reach', `${attack.cuts[0].reach} px`]] },
  heavy: ({ phases }) => ({ description: 'Hold to charge, release to draw and cut.', stats: [['Charge', `${phases[0].time}s`], ['Damage', `x${phases[0].multiplier}`], ['Reach', `${phases[0].reach} px`]] }),
  defend: { title: 'Parry', description: 'Cut through a gold attack just before it lands.', stats: [['Window', `${CONFIG.defend.window}s`], ['Counter damage', `x${CONFIG.damage.multipliers.parry / 2}`], ['Stance', `${CONFIG.defend.stanceDuration}s`]] },
});
