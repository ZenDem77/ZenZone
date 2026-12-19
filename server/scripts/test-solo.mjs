import { SoloGame } from '../../world/SoloGame.js';
import { InputFrame } from '../../world/InputFrame.js';
import { CONFIG } from '../../data/config.js';
import { ITEMS } from '../../data/items.js';
import { LevelPlanner } from '../../systems/LevelPlanner.js';
import { CheckpointSystem } from '../../systems/CheckpointSystem.js';
import { CharacterWriter } from '../src/persistence/CharacterWriter.js';

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};
const idle = new InputFrame();
const run = (game, seconds, frame = () => idle) => {
  for (let i = 0; i < seconds * CONFIG.loop.updatesPerSecond; i++) game.update(frame(game));
};
const character = (overrides = {}) => ({
  slot: 2,
  version: CONFIG.save.version,
  classId: 'ranged',
  level: 12,
  levelProgress: 0,
  inventory: {},
  difficulty: 1,
  playtime: 100,
  bossesDefeated: [],
  coopBossesDefeated: {},
  checkpoints: { 1: { level: 12, levelProgress: 0, inventory: {} } },
  moment: { area: 'map', x: 900, y: 700, hp: 50, dashCharges: 1, healCooldown: 3 },
  updateNotice: false,
  ...overrides,
});

const game = new SoloGame(character(), 11);
check('restores position from moment', game.player.x === 900 && game.player.y === 700, `${game.player.x},${game.player.y}`);
check('restores HP from moment', game.player.hp === 50, `hp ${game.player.hp}`);
check('enemies spawned fresh', game.map.enemies.length > 0, `${game.map.enemies.length} enemies`);

const fromBoss = new SoloGame(character({ moment: { area: 'map', atEntrance: true, hp: 42 } }), 12);
const exit = fromBoss.map.entrance.exitPoint;
check('boss-room logout restores outside the entrance', fromBoss.player.x === exit.x && fromBoss.player.y === exit.y && fromBoss.player.hp === 42);

const keyBefore = game.progressKey();
run(game, 2);
check('playtime counts', game.run.playtime > 101, `${game.run.playtime.toFixed(2)}s`);
check('playtime alone is not a progress change', game.progressKey() === keyBefore);

const material = ITEMS.shard1;
game.player.inventory.add(material.id, 200);
game.player.lastCombatAt = -Infinity;
const levelBefore = game.player.level;
const gained = game.levelUp({ [material.id]: 50 });
check('level up with materials on the map', gained > 0 && game.player.level === levelBefore + gained, `+${gained} to ${game.player.level}`);
check('level up spent the materials', game.player.inventory.count(material.id) <= 150);
check('a level up is a progress change', game.progressKey() !== keyBefore);

game.player.x = game.map.entrance.x;
game.player.y = game.map.entrance.y;
run(game, 0.1);
check('touching the entrance enters the boss room', game.area === 'bossRoom' && game.intro !== null);
check('no leveling in the boss room', game.levelUp({ [material.id]: 10 }) === 0);
const bossMoment = game.moment();
check('boss room moment is outside the entrance', bossMoment.atEntrance === true && bossMoment.x === undefined && Number.isFinite(bossMoment.hp));
const playerAtIntro = { x: game.player.x, clock: game.clock };
run(game, 1, () => new InputFrame({ move: { x: 1, y: 0 } }));
check('world waits during the intro', game.player.x === playerAtIntro.x && game.clock === playerAtIntro.clock);
run(game, CONFIG.bossIntro.duration);
check('battle starts after the intro', game.intro === null && Number.isFinite(game.bossRoom.boss.dormantUntil));
game.bossRoom.boss.takeDamage(1e12, game.clock);
run(game, CONFIG.bossRoom.victoryDelay + 1);
check('killing the boss wins the run', game.area === 'end' && game.end.result === 'win');
check('boss counted in bossesDefeated', game.run.bossesDefeated.includes(1));
check('cannot revive after a win', game.choose('revive') === false);
check('continue to the next difficulty', game.choose('continue') && game.run.difficulty === 2 && game.area === 'map');
check('entry checkpoint recorded for difficulty 2', game.progress().checkpoints[2]?.level === game.player.level);
check('player stands outside the entrance', game.player.x === exit.x && game.player.y === exit.y);

game.player.inventory.add(ITEMS.shard2.id, 400);
game.player.lastCombatAt = -Infinity;
game.levelUp({ [ITEMS.shard2.id]: 400 });
const levelAtDeath = game.player.level;
const expectedRevive = CheckpointSystem.reviveLevel(game.player);
game.player.takeDamage(1e12, game.clock);
run(game, 0.1);
check('death ends the run', game.area === 'end' && game.end.result === 'loss');
check('no moment after death', game.moment() === null);
const afterDeath = game.progress();
check('death penalty applied to the record', afterDeath.level === expectedRevive && afterDeath.level < levelAtDeath, `level ${levelAtDeath} -> ${afterDeath.level}`);
check('revive restarts on the map', game.choose('revive') && game.area === 'map' && game.player.alive && game.player.level === afterDeath.level);
check('revive starts at full HP', game.player.hp === game.player.maxHp);

const bot = (g) => {
  if (g.area === 'end') {
    g.choose('revive');
    return idle;
  }
  const target = g.world.enemies.find((enemy) => enemy.alive);
  if (!target) return idle;
  const toward = { x: target.x - g.player.x, y: target.y - g.player.y };
  return new InputFrame({ move: toward, aim: { x: target.x, y: target.y }, attackDown: true, presses: { attack: g.clock } });
};
run(game, 60, bot);
check('a minute of fighting runs without errors', true, `area ${game.area}, level ${game.player?.level ?? '-'}`);

const replay = (seed) => {
  const g = new SoloGame(character(), seed);
  run(g, 20, bot);
  return JSON.stringify([g.player.x, g.player.y, g.player.hp, g.map.enemies.map((enemy) => [enemy.x, enemy.y, enemy.hp])]);
};
check('same seed and inputs give the same game', replay(5) === replay(5));
check('levels still follow LevelPlanner', LevelPlanner.levelCost(10) > 0);

const writes = [];
const store = { write: async (userId, slot, columns) => writes.push({ at: Date.now(), columns }) };
const source = new SoloGame(character(), 21);
const writer = new CharacterWriter(store, 'user', 2, source);
writer.start();
source.player.inventory.add(material.id, 1);
writer.check();
source.player.inventory.add(material.id, 1);
writer.check();
await new Promise((resolve) => setTimeout(resolve, CONFIG.net.persistence.progressBatch * 1000 + 300));
check('changes within 1 s are written once', writes.length === 1, `${writes.length} write(s)`);
check('progress write has no moment', writes[0] && !('moment' in writes[0].columns));
await new Promise((resolve) => setTimeout(resolve, CONFIG.net.persistence.momentInterval * 1000));
check('moment written every 5 s', writes.some((write) => write.columns.moment), `${writes.length} write(s)`);
await writer.stop();
const last = writes[writes.length - 1].columns;
check('stop flushes progress and moment', last.moment && last.inventory[material.id] === 2);
check('revision increases with each write', writes.every((write, index) => index === 0 || write.columns.revision > writes[index - 1].columns.revision));

console.log(failures === 0 ? '\nSolo game test passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
