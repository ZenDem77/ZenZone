import { createHash } from 'node:crypto';
import { CONFIG } from '../../data/config.js';
import { COOP_BOSSES } from '../../data/bosses.js';
import { getClass } from '../../data/classes.js';
import { CoopBossWorld } from '../../world/CoopBossWorld.js';
import { PlayerFactory } from '../../world/PlayerFactory.js';
import { InputFrame } from '../../world/InputFrame.js';
import { TimeSystem } from '../../systems/TimeSystem.js';
import { SaveFormat } from '../../systems/SaveFormat.js';

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};
const step = 1 / CONFIG.loop.updatesPerSecond;
const definition = COOP_BOSSES.warden;
const classes = ['melee', 'ranged', 'melee', 'ranged'];
const makePlayers = (count, level = 30) => classes.slice(0, count).map((classId) => {
  const player = PlayerFactory.create(getClass(classId), 0, 0);
  SaveFormat.applyToPlayer({ level, inventory: {}, levelProgress: 0, difficulty: 1, checkpoint: { level, levelProgress: 0, inventory: {} } }, player);
  return player;
});
const makeWorld = (count, seed = 5, level = 30) => {
  const world = new CoopBossWorld(new TimeSystem(), seed);
  const players = makePlayers(count, level);
  world.setup(players, definition, 0);
  world.startBattle(0);
  return { world, players, clock: 0 };
};
const fight = (state, seconds, script) => {
  for (let i = 0; i < seconds / step; i++) {
    const frames = new Map(state.players.map((player, index) => [player, script(player, index, state)]));
    state.world.step(step, state.clock, frames);
    state.clock += step;
    const outcome = state.world.outcome(state.clock);
    if (outcome) return outcome;
  }
  return null;
};
const attackBoss = (player, index, { world, clock }) => {
  const boss = world.boss;
  const angle = (index / 4) * Math.PI * 2;
  const goal = { x: boss.x + Math.cos(angle) * 180, y: boss.y + Math.sin(angle) * 180 };
  const tapping = Math.floor(clock * 60) % 9 === index;
  const presses = tapping ? { attack: clock } : {};
  return new InputFrame({ move: { x: goal.x - player.x, y: goal.y - player.y }, aim: { x: boss.x, y: boss.y }, attackDown: tapping, presses });
};

for (const [count, hp, damage] of [[1, 1, 1], [2, 2, 1.5], [3, 3, 2], [4, 4, 2.5]]) {
  const { world } = makeWorld(count);
  const okHp = world.boss.maxHp === Math.round(definition.stats.hp * hp);
  const okDamage = Math.abs(world.boss.damageValue - definition.stats.damage * damage) < 1e-9;
  check(`${count} player${count > 1 ? 's' : ''}: HP x${hp}, damage x${damage}`, okHp && okDamage, `hp ${world.boss.maxHp}, damage ${world.boss.damageValue}`);
}

{
  const state = makeWorld(3);
  const xs = state.players.map((player) => player.x);
  check('players spawn side by side', new Set(xs).size === 3 && state.players.every((player) => player.y === CONFIG.bossRoom.playerSpawn.y));
  const targets = new Set();
  state.world.events.listen((type, data) => { if (type === 'bossTarget') targets.add(data.target); });
  fight(state, 25, attackBoss);
  check('boss spreads its attention over several players', targets.size >= 2, `${targets.size} targeted`);
  check('scaling stays fixed during the fight', state.world.boss.maxHp === definition.stats.hp * 3);
}

{
  const state = makeWorld(2);
  const { world, players } = state;
  const boss = world.boss;
  boss.dormantUntil = -Infinity;
  players[0].x = boss.x; players[0].y = boss.y + boss.radius + 60;
  players[1].x = boss.x + 70; players[1].y = boss.y + boss.radius + 60;
  const before = players.map((player) => player.hp);
  boss.forceAttack(players[0], 'normal', 'slash');
  fight(state, CONFIG.boss.windups.normal + 0.3, () => new InputFrame());
  check('a slash hits every player in its area', players.every((player, index) => player.hp < before[index]), players.map((player, index) => `${(before[index] - player.hp).toFixed(1)}`).join(' / '));
}

{
  const state = makeWorld(2);
  const { world, players } = state;
  const downedEvents = [];
  world.events.listen((type, data) => { if (type === 'playerDowned') downedEvents.push(data.player); });
  world.down(players[0]);
  fight(state, 0.5, () => new InputFrame());
  check('a disconnect or 0 HP downs the player', !players[0].alive && downedEvents[0] === players[0]);
  check('the boss turns to the standing player', world.targetOf(world.boss) === players[1]);
  world.down(players[1]);
  const outcome = fight(state, CONFIG.coop.failDelay + 0.2, () => new InputFrame());
  check('everyone downed fails the run', outcome === 'fail');
}

{
  const state = makeWorld(2);
  state.world.boss.hp = 1;
  const outcome = fight(state, 20, attackBoss);
  check('defeating the boss wins', outcome === 'win' && !state.world.boss.alive, `outcome ${outcome}, boss hp ${state.world.boss.hp}, alive ${state.players.map((p) => p.alive)} victoryAt ${state.world.victoryAt}`);
}

{
  const run = () => {
    const state = makeWorld(4, 21);
    const hash = createHash('md5');
    for (let i = 0; i < 60 * 20; i++) {
      fight(state, step, attackBoss);
      hash.update(`${state.players.map((player) => `${player.x.toFixed(3)},${player.y.toFixed(3)},${player.hp.toFixed(3)}`).join(';')}|${state.world.boss.x.toFixed(3)},${state.world.boss.hp.toFixed(3)}`);
    }
    return hash.digest('hex');
  };
  check('same seed gives the same fight', run() === run());
}

console.log(failures ? `\n${failures} check(s) failed` : '\nCo-op simulation test passed');
process.exit(failures ? 1 : 0);
