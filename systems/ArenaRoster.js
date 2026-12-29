import { ARENA_BOSSES } from '../data/arenaBosses/index.js';
import { Device } from './Device.js';
import { DungeonSpawner } from './DungeonSpawner.js';
import { StatSystem } from './StatSystem.js';

export class ArenaRoster {
  static shown(released = Device.released) {
    return ARENA_BOSSES.filter(({ finished }) => finished || !released);
  }

  static create(entry, spot, run) {
    const boss = DungeonSpawner.create(entry.kind, spot, entry.level, run);
    boss.setRank(entry.rank);
    boss.maxHp = Math.round(entry.hits * StatSystem.referenceHit(entry.level, boss.stat('defense')));
    boss.hp = boss.maxHp;
    boss.exp = 0;
    return boss;
  }
}
