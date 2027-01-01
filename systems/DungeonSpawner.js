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
import { Pash } from '../entities/pash/Pash.js';
import { Yori } from '../entities/yori/Yori.js';
import { StatSystem } from './StatSystem.js';

const TYPES = { shieldbearer: Shieldbearer, bomber: Bomber, mender: Mender, burrower: Burrower, splitter: Splitter, summoner: Summoner, matt: Matt, qyrie: Qyrie, moonTwin: MoonTwin, terence: Terence, frank: Frank, pash: Pash, yori: Yori };

export class DungeonSpawner {
  static create(kind, point, level, run, share = 1) {
    const tier = { ...(DUNGEON_TIERS[kind] ?? ENEMY_TIERS[kind]), detectionRange: Infinity };
    const behavior = { ...ENEMY_BEHAVIOR, alertDuration: 0, ...DUNGEON_BEHAVIORS[kind] };
    const enemy = new (TYPES[kind] ?? Enemy)(kind, StatSystem.enemyTier(kind, tier, level, run.difficulty), level, point.x, point.y, behavior);
    enemy.exp = DungeonSpawner.expFor(kind, level, run, share);
    enemy.state = 'chasing';
    return enemy;
  }

  static expFor(kind, level, run, share = 1) {
    const { dungeonExpShare = 1 } = run.settings;
    return StatSystem.killExp(DUNGEON_TIERS[kind] ?? ENEMY_TIERS[kind], level, run.settings) * DUNGEON_RULES.expBonus * dungeonExpShare * share;
  }

  static gateShare(gateLevel, playerLevel) {
    const { grace, perLevel, least } = DUNGEON_RULES.lowGate;
    return Math.max(least, 1 - perLevel * Math.max(0, playerLevel - gateLevel - grace));
  }
}
