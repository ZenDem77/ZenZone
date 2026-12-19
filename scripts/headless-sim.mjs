import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { TimeSystem } from '../systems/TimeSystem.js';
import { SeededRandom } from '../systems/SeededRandom.js';
import { MapWorld } from '../world/MapWorld.js';
import { PlayerFactory } from '../world/PlayerFactory.js';
import { InputFrame } from '../world/InputFrame.js';
import { Run } from '../world/Run.js';

const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};

const seconds = Number(option('seconds', 60));
const classIds = option('class', 'melee,ranged').split(',');
const seed = Number(option('seed', 7));
const step = 1 / CONFIG.loop.updatesPerSecond;

const finite = (value) => Number.isFinite(value);
const checkEntity = (label, entity, tick) => {
  if (!finite(entity.x) || !finite(entity.y) || !finite(entity.hp)) {
    throw new Error(`${label} has an invalid position or HP at tick ${tick}: ${entity.x}, ${entity.y}, ${entity.hp}`);
  }
};

class Bot {
  constructor(seedValue) {
    this.random = new SeededRandom(seedValue);
    this.holding = false;
    this.wander = { x: 1, y: 0 };
    this.wanderUntil = 0;
  }

  nearest(world) {
    const { player } = world;
    let best = null;
    let bestDistance = Infinity;
    world.enemies.forEach((enemy) => {
      if (!enemy.alive) return;
      const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (distance < bestDistance) {
        best = enemy;
        bestDistance = distance;
      }
    });
    return { enemy: best, distance: bestDistance };
  }

  frame(world, clock) {
    const { player } = world;
    const { enemy, distance } = this.nearest(world);
    const presses = {};
    let move = { x: 0, y: 0 };
    let aim = { x: player.x + 1, y: player.y };
    let attack = false;
    if (enemy && distance < 900) {
      aim = { x: enemy.x, y: enemy.y };
      const toward = { x: enemy.x - player.x, y: enemy.y - player.y };
      const reach = player.reach ?? 80;
      if (distance > reach * 0.8) move = toward;
      else move = { x: -toward.y, y: toward.x };
      attack = distance < reach * 2.5 && this.random.next() > 0.05;
    } else {
      if (clock >= this.wanderUntil) {
        const angle = this.random.next() * Math.PI * 2;
        this.wander = { x: Math.cos(angle), y: Math.sin(angle) };
        this.wanderUntil = clock + 1 + this.random.next() * 2;
      }
      move = this.wander;
    }
    if (attack && !this.holding) presses.attack = clock;
    this.holding = attack;
    if (this.random.next() < 0.01) presses.dash = clock;
    if (enemy && distance < 200 && this.random.next() < 0.03) presses.defend = clock;
    if (player.hp < player.maxHp * 0.5 && this.random.next() < 0.05) presses.heal = clock;
    return new InputFrame({ move, aim, attackDown: attack, presses });
  }
}

const runClass = (classId) => {
  const time = new TimeSystem();
  const run = new Run(classId, 1);
  const world = new MapWorld(time, seed);
  const classDef = getClass(classId);
  const counts = {};
  world.events.listen((type) => {
    counts[type] = (counts[type] ?? 0) + 1;
  });
  const spawnPlayer = () => {
    const { x, y } = world.map.center;
    world.player = PlayerFactory.create(classDef, x, y);
    world.player.levelCap = run.settings.levelCap;
    world.player.difficulty = run.difficulty;
  };
  world.setDifficulty(run.settings, run.difficulty);
  spawnPlayer();
  world.spawn();
  world.reset();
  const bot = new Bot(seed + classId.length);
  const enemiesAtStart = world.enemies.length;
  let clock = 0;
  let realTime = 0;
  let ticks = 0;
  let deaths = 0;
  let entranceTouches = 0;
  let kills = 0;
  world.events.listen((type) => {
    if (type === 'enemyDefeated') kills++;
  });
  const started = process.hrtime.bigint();
  while (clock < seconds) {
    const gameStep = step * time.scale();
    time.advance(step);
    realTime += step;
    if (gameStep > 0) {
      world.focusSpeed = 1;
      world.step(gameStep, clock, bot.frame(world, clock));
      clock += gameStep;
      if (!world.player.alive) {
        deaths++;
        spawnPlayer();
        world.reset();
      }
      if (world.updateArea(gameStep)) {
        entranceTouches++;
        world.player.x = world.map.center.x;
        world.player.y = world.map.center.y;
        world.player.resetMotion();
      }
    }
    ticks++;
    checkEntity('player', world.player, ticks);
    world.enemies.forEach((enemy, index) => checkEntity(`enemy ${index}`, enemy, ticks));
    if (realTime > seconds * 20) throw new Error('game clock stopped advancing');
  }
  const fingerprint = [world.player, ...world.enemies].map((entity) => `${entity.x.toFixed(3)},${entity.y.toFixed(3)},${entity.hp.toFixed(3)}`).join(';');
  const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
  return {
    classId,
    gameSeconds: Number(clock.toFixed(2)),
    ticks,
    enemiesAtStart,
    enemiesNow: world.enemies.filter((enemy) => enemy.alive).length,
    kills,
    deaths,
    entranceTouches,
    level: world.player.level,
    events: Object.keys(counts).length,
    damageEvents: counts.damage ?? 0,
    realMs: Math.round(elapsedMs),
    fingerprint,
  };
};

try {
  const results = classIds.map(runClass);
  const repeats = classIds.map(runClass);
  results.forEach((result, index) => {
    result.deterministic = result.fingerprint === repeats[index].fingerprint;
    delete result.fingerprint;
  });
  console.table(results);
  if (results.some((result) => !result.deterministic)) throw new Error('the same seed gave different results');
  console.log(`Headless simulation passed: ${seconds} s of game time per class, seed ${seed}.`);
} catch (error) {
  console.error('Headless simulation failed:');
  console.error(error);
  process.exit(1);
}
