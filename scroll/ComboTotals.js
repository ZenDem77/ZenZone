import { CONFIG } from '../data/config.js';
import { CHAIN_CUTS } from '../data/reaper/chains.js';
import { REAPER_PATHS } from '../data/reaper/paths.js';
import { ComboChain } from '../entities/reaper/ComboChain.js';
import { WholeNumber } from '../systems/WholeNumber.js';

const [PATH] = REAPER_PATHS;
const NOW = 0;
const LAST_CUT = 'butchery3';

export class ComboTotals {
  static level(rank) {
    return rank === 0 ? 1 : CONFIG.classUpgrades.levels[rank - 1];
  }

  static heavy(player, rank, phase) {
    const { settings } = player.heavy;
    const { phases, maxMultiplier, burst = rank > 1 ? PATH.next.heavy.burst : 0 } = settings;
    return phase === phases.length - 1 ? maxMultiplier + burst : phases[phase].multiplier;
  }

  static of({ keys, rank }, player) {
    const { attack } = player.classDef;
    const { lastCut } = player.pathSkill?.settings ?? PATH.skill;
    const chain = new ComboChain(attack);
    const press = {
      click: () => attack.cuts[chain.click(NOW).index].multiplier,
      skill: () => {
        const { id, last } = chain.cut(NOW);
        if (last) {
          chain.finishRoute();
          chain.finished(true);
        }
        return id === LAST_CUT ? lastCut : CHAIN_CUTS[id].multiplier;
      },
      dodge: () => {
        chain.pay(NOW);
        return 0;
      },
      hold: (phase) => {
        const total = ComboTotals.heavy(player, rank, phase);
        chain.finished(true);
        chain.encore(NOW, PATH.next.heavy.encore);
        return total;
      },
    };
    return keys.reduce((sum, key) => sum + (key.startsWith('hold') ? press.hold(Number(key.at(-1))) : press[key]()), 0);
  }

  static shown(row, player) {
    return WholeNumber.percent(ComboTotals.of(row, player));
  }
}
