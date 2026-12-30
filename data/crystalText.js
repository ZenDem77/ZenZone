export const CRYSTAL_SOURCE_LABEL = { standard: 'Where to get it', simple: 'Where to get it' };

export const CRYSTAL_TEXT = {
  hexaCrystal: {
    about: { standard: 'Pays for the class upgrades at levels {firstUpgradeLevel} and {secondUpgradeLevel}. Each one costs {upgradeCost}.', simple: 'Makes your class stronger at levels {firstUpgradeLevel} and {secondUpgradeLevel}.' },
    source: { standard: 'Beat {bossName} for the first time on each difficulty. Rematches give none.', simple: 'Beat {bossName} once on each difficulty.' },
  },
  pentaCrystal: {
    about: {
      katana: { standard: 'Pays for minor upgrades, {minorCost} each.', simple: 'Buys small upgrades.' },
      scythe: { standard: 'Pays for minor upgrades, {minorCost} each.', simple: 'Buys small upgrades.' },
      dagger: { standard: 'Pays for minor upgrades, {minorCost} each.', simple: 'Buys small upgrades.' },
      standard: 'Pays for minor upgrades, {minorCost} each. From the second class upgrade on, {switchCost} can switch your path.',
      simple: 'Buys small upgrades. Save {switchCost} to switch your path.',
    },
    source: { standard: 'Legends have a {pentaChancePct}% chance on {challengerName}, and the {pentaGuarantee}th in a row always drops one. On {apexName} it is {pentaApexChancePct}% and the {pentaApexGuarantee}th. Rank S dungeons and some quests there give them too.', simple: 'Beat Legends on {challengerName} or {apexName}. Rank S dungeons and some quests on {apexName} give them too.' },
  },
  octaCrystal: {
    about: { standard: 'Unlocks your final class and its ultimate at level {finalLevel}. It costs {finalCost}.', simple: '{finalCost} of these unlock your final class at level {finalLevel}.' },
    source: { standard: 'Clear a rank A dungeon on {apexName} and open the boss chest. Each chest holds one.', simple: 'Beat a rank A dungeon on {apexName} and open the chest.' },
  },
};
