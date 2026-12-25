import { newRun, press } from '../tests/helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const SECONDS = 60;
const HP = 1e12;
const SCENES = {
  single: { distance: { melee: 100, ranged: 240, summon: 190 }, offsets: [[0, 0]] },
  group: { distance: { melee: 100, ranged: 240, summon: 190 }, offsets: [[0, 0], [30, -60], [30, 60], [70, -25], [70, 25]] },
};

const play = (classDef, path, rank, scene, { hpShare = 1, defendEvery = 0 }, report = {}) => {
  const game = newRun(classDef.id, 7);
  const state = game.currentState;
  const { player } = state;
  state.spawner.update = () => {};
  player.levelCap = 100;
  player.level = CONFIG.classUpgrades.levels[1];
  player.setPath(path, rank);
  player.hp = player.maxHp * hpShare;
  const distance = scene.distance[classDef.id];
  state.enemies = scene.offsets.map(([x, y]) => {
    const enemy = state.spawner.createEnemy('elite', { x: player.x + distance + x, y: player.y + y });
    return Object.assign(enemy, { hp: HP, maxHp: HP, level: player.level, dormantUntil: Infinity, state: 'chasing' });
  });
  const home = { x: player.x, y: player.y };
  const spots = state.enemies.map(({ x, y }) => ({ x, y }));
  const { input } = game;
  let defendAt = defendEvery;
  while (game.clock < SECONDS) {
    const point = state.camera.worldToScreen(spots[0]);
    Object.assign(input.mouse, { x: point.x, y: point.y });
    if (player.heavy.isFull(game.clock)) input.mouse.buttons.delete('Mouse0');
    else input.mouse.buttons.add('Mouse0');
    if (player.pathSkill?.isReady(game.clock) && !player.heavy.holding) press(game, 'KeyE');
    if (player.ultimate?.isReady(game.clock) && !player.heavy.holding) {
      report.uses = [...(report.uses ?? []), game.clock];
      press(game, 'KeyQ');
    }
    if (defendEvery > 0 && game.clock >= defendAt) {
      defendAt += defendEvery;
      player.passive?.onDefense(game.clock, state);
      player.ultimate?.gainDefense();
    }
    game.update();
    player.hp = player.maxHp * hpShare;
    if (!player.isHeavyDashing()) Object.assign(player, home);
    state.enemies.forEach((enemy, index) => Object.assign(enemy, spots[index], { knockback: null }));
  }
  const unit = DamageSystem.calculate({ ...player, level: player.level, stat: (key) => player.stat(key) }, state.enemies[0], 'normal');
  return state.enemies.reduce((sum, enemy) => sum + HP - enemy.hp, 0) / unit / SECONDS;
};

const conditions = {
  steady: {},
  skilled: { hpShare: 0.5, defendEvery: 6 },
};
const rows = {};
const charges = {};
const only = process.argv.slice(2);
for (const classDef of CLASSES.filter(({ id }) => !only.length || only.includes(id))) {
  const builds = [[[], 0], ...classDef.paths.flatMap((branch) => [[[branch.id], 0], [[branch.id], 2], [[branch.id, branch.next.id], 0], [[branch.id, branch.next.id], 4], ...ClassSystem.fullPaths(branch, 3).map((path) => [path, 4])])];
  const base = {};
  for (const [path, rank] of builds) {
    const row = {};
    for (const [sceneName, scene] of Object.entries(SCENES)) {
      for (const [name, condition] of Object.entries(conditions)) {
        const key = `${sceneName} ${name}`;
        const report = {};
        const value = play(classDef, path, rank, scene, condition, report);
        if (path.length === 3) charges[path[2]] = { ...charges[path[2]], [key]: report.uses ? `${report.uses[0].toFixed(0)}s` : `over ${SECONDS}s` };
        base[key] ??= value;
        row[key] = `${value.toFixed(2)} (${value >= base[key] ? '+' : ''}${Math.round((value / base[key] - 1) * 100)}%)`;
      }
    }
    rows[`${path.at(-1) ?? classDef.name}${rank ? ` +${rank} minors` : ''}`] = row;
  }
}
console.log(`Normal hits of damage per second over ${SECONDS}s of standing still and attacking at level ${CONFIG.classUpgrades.levels[1]}.`);
console.log('"skilled" plays at 50% HP and lands a parry or perfect dodge every 6s.');
console.table(rows);
console.log('Time until the first ultimate, starting from an empty charge.');
console.table(charges);
