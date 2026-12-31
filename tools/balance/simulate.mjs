import { newRun, press, seedRandom } from '../../tests/helpers/headless.mjs';
import { CONFIG } from '../../data/config.js';
import { TUTORIAL_TRAINERS } from '../../data/enemies.js';
import { Enemy } from '../../entities/Enemy.js';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { bossDuel } from './bossDuel.mjs';
import { DaggerBot } from './DaggerBot.mjs';
import { DuelBot, SKILLS } from './DuelBot.mjs';
import { KatanaBot } from './KatanaBot.mjs';
import { ReaperBot } from './ReaperBot.mjs';

const HP = 1e12;
const BOTS = { katana: KatanaBot, scythe: ReaperBot, dagger: DaggerBot };
const ROAMS = ['dagger'];
export const LEVEL = CONFIG.classUpgrades.levels[1];
export const SCENES = {
  single: { distance: { melee: 100, ranged: 240, summon: 190, mage: 200, katana: 100, scythe: 100, dagger: 90 }, offsets: [[0, 0]] },
  group: { distance: { melee: 100, ranged: 240, summon: 190, mage: 200, katana: 100, scythe: 100, dagger: 90 }, offsets: [[0, 0], [30, -60], [30, 60], [70, -25], [70, 25]] },
};
export const CONDITIONS = { steady: {}, skilled: { hpShare: 0.5, defendEvery: 6 } };

const begin = (classId, path, rank, seed) => {
  const game = newRun(classId, seed);
  const state = game.currentState;
  const { player } = state;
  state.spawner.update = () => {};
  player.levelCap = 100;
  player.level = LEVEL;
  player.setPath(path, rank);
  player.hp = player.maxHp;
  return { game, state, player };
};

const perHit = (player, enemy) => DamageSystem.calculate({ ...player, level: player.level, stat: (key) => player.stat(key) }, enemy, 'normal');
const dealt = (enemies) => enemies.reduce((sum, enemy) => sum + HP - enemy.hp, 0);

export const stand = ({ classId, path, rank, scene, condition, seconds = 60 }) => {
  const { hpShare = 1, defendEvery = 0 } = CONDITIONS[condition];
  const { game, state, player } = begin(classId, path, rank, 7);
  player.hp = player.maxHp * hpShare;
  const { distance, offsets } = SCENES[scene];
  state.enemies = offsets.map(([x, y]) => {
    const enemy = state.spawner.createEnemy('elite', { x: player.x + distance[classId] + x, y: player.y + y });
    return Object.assign(enemy, { hp: HP, maxHp: HP, level: player.level, dormantUntil: Infinity, state: 'chasing' });
  });
  const home = { x: player.x, y: player.y };
  const spots = state.enemies.map(({ x, y }) => ({ x, y }));
  const { input } = game;
  const uses = [];
  let defendAt = defendEvery;
  while (game.clock < seconds) {
    const point = state.camera.worldToScreen(spots[0]);
    Object.assign(input.mouse, { x: point.x, y: point.y });
    if (player.heavy.isFull(game.clock)) input.mouse.buttons.delete('Mouse0');
    else input.mouse.buttons.add('Mouse0');
    if (player.pathSkill?.isReady(game.clock) && !player.heavy.holding) press(game, 'KeyE');
    if (player.ultimate?.isReady(game.clock) && !player.heavy.holding) {
      uses.push(game.clock);
      press(game, 'KeyQ');
    }
    if (defendEvery > 0 && game.clock >= defendAt) {
      defendAt += defendEvery;
      player.passive?.onDefense(game.clock, state);
      player.ultimate?.gainDefense();
      if (player.elements) {
        player.elements.add(state.enemies[0], player.skillConfig.stacks, state);
        player.heavy.cooldownEndsAt = game.clock;
      }
    }
    game.update();
    player.hp = player.maxHp * hpShare;
    if (!player.isHeavyDashing()) Object.assign(player, home);
    state.enemies.forEach((enemy, index) => Object.assign(enemy, spots[index], { knockback: null }));
  }
  return { value: dealt(state.enemies) / perHit(player, state.enemies[0]) / seconds, first: uses[0] ?? null };
};

export const duel = ({ classId, path, rank, scene, skill, seed, seconds = 90 }) => {
  const { game, state, player } = begin(classId, path, rank, seed);
  const { distance, offsets } = SCENES[scene];
  const tier = StatSystem.enemyTier('dummy', TUTORIAL_TRAINERS.dummy, LEVEL, 1);
  state.enemies = offsets.map(([x, y]) => Object.assign(new Enemy('dummy', tier, LEVEL, player.x + distance[classId] + x, player.y + y), { hp: HP, maxHp: HP }));
  Object.assign(state, { camps: null, grantTitles() {} });
  const home = { x: player.x, y: player.y };
  const spots = state.enemies.map(({ x, y }) => ({ x, y }));
  const [dummy] = state.enemies;
  let turn = seed * 7919;
  const random = () => { turn = (turn * 16807 + 11) % 2147483647; return turn / 2147483647; };
  const face = () => Object.assign(game.input.mouse, state.camera.worldToScreen(dummy));
  const bot = new (BOTS[classId] ?? DuelBot)({ game, state, player, dummy, face }, SKILLS[skill], random);
  seedRandom(seed);
  let guard = seconds * 60 * 4;
  let total = 0;
  let chargedAt = null;
  while (game.clock < seconds && guard-- > 0) {
    if (!state.cinematic) bot.tick();
    game.update();
    if (player.ultimate?.charged) chargedAt ??= game.clock;
    total += dealt(state.enemies);
    state.enemies.forEach((enemy) => { enemy.hp = HP; });
    player.hp = player.maxHp;
    if (!ROAMS.includes(classId) && !player.isHeavyDashing() && !player.isDashing?.(game.clock)) Object.assign(player, home);
    state.enemies.forEach((enemy, index) => Object.assign(enemy, spots[index], { knockback: null }));
  }
  const { dodges, defends, wounds, skills, ultimates } = player.counters;
  return { value: total / perHit(player, dummy) / game.clock, report: { chargedAt, faced: bot.faced, dodged: dodges.red + dodges.gold, parried: defends, wounds, skills, ultimates, ...bot.done } };
};

export const KINDS = { stand, duel, boss: bossDuel };
