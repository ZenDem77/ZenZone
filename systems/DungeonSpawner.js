import { DUNGEON_RULES } from '../data/dungeons.js';
import { DUNGEON_BEHAVIORS, DUNGEON_TIERS, ENEMY_BEHAVIOR, ENEMY_TIERS } from '../data/enemies.js';
import { Bomber } from '../entities/dungeon/Bomber.js';
import { Burrower } from '../entities/dungeon/Burrower.js';
import { Frank } from '../entities/dungeon/Frank.js';
import { Matt } from '../entities/dungeon/Matt.js';
import { Mender } from '../entities/dungeon/Mender.js';
import { MoonTwin } from '../entities/dungeon/MoonTwin.js';
import { Qyrie } from '../entities/dungeon/Qyrie.js';
import { Shieldbearer } from '../entities/dungeon/Shieldbearer.js';
import { Splitter } from '../entities/dungeon/Splitter.js';
import { Summoner } from '../entities/dungeon/Summoner.js';
import { Terence } from '../entities/dungeon/Terence.js';
import { Enemy } from '../entities/Enemy.js';
import { StatSystem } from './StatSystem.js';

const TYPES = { shieldbearer: Shieldbearer, bomber: Bomber, mender: Mender, burrower: Burrower, splitter: Splitter, summoner: Summoner, matt: Matt, qyrie: Qyrie, moonTwin: MoonTwin, terence: Terence, frank: Frank };

export class DungeonSpawner {
  static create(kind, point, level, run) {
    const tier = { ...(DUNGEON_TIERS[kind] ?? ENEMY_TIERS[kind]), detectionRange: Infinity };
    const behavior = { ...ENEMY_BEHAVIOR, alertDuration: 0, ...DUNGEON_BEHAVIORS[kind] };
    const enemy = new (TYPES[kind] ?? Enemy)(kind, StatSystem.enemyTier(kind, tier, level, run.difficulty), level, point.x, point.y, behavior);
    enemy.exp = DungeonSpawner.expFor(kind, level, run);
    enemy.state = 'chasing';
    return enemy;
  }

  static expFor(kind, level, run) {
    const { exp, expPerLevel } = DUNGEON_TIERS[kind] ?? ENEMY_TIERS[kind];
    return exp * run.settings.expMultiplier * (1 + expPerLevel * (level - 1)) * DUNGEON_RULES.expBonus;
  }
}
