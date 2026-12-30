import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { BLESSINGS } from '../data/blessings.js';
import { CONFIG } from '../data/config.js';
import { DUNGEON_RANKS, DUNGEON_ROOM, DUNGEON_RULES, DUNGEON_THEMES, ENEMY_COSTS, GATE_RULES } from '../data/dungeons.js';
import { DUNGEON_TIERS } from '../data/enemies.js';
import { StatSystem } from '../systems/StatSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { DungeonPlan } from '../world/DungeonPlan.js';
import { GateRenderer } from '../render/GateRenderer.js';
import { GateSystem } from '../systems/GateSystem.js';
import { CRYSTAL_TEXT } from '../data/crystalText.js';
import { CrystalBar } from '../ui/character/CrystalBar.js';
import { ClassTab } from '../ui/character/ClassTab.js';
import { GateBoard } from '../world/GateBoard.js';

const { slotKeyPrefix } = CONFIG.save;

const onDifficulty = (difficulty, level = 80, classId = 'melee') => {
  const game = newRun(classId);
  const { player } = game.run;
  game.run.difficulty = difficulty;
  player.level = level;
  player.hp = player.maxHp;
  game.changeState('Map', { resume: true, player, rescale: true });
  game.currentState.enemies = [];
  run(game, 3);
  return game;
};

const openGate = (game, rank = 'B') => {
  const { gates, player } = game.run;
  const gate = gates.open[0];
  gate.rank = rank;
  gate.level = GateBoard.levelFor(rank, player.level, game.run.settings.levelCap);
  return gate;
};

const inside = (rank = 'B', options = {}) => {
  const { difficulty = 3, level = 80, classId } = options;
  const game = onDifficulty(difficulty, level, classId);
  const gate = openGate(game, rank);
  game.changeState('Dungeon', { player: game.run.player, gate });
  game.run.player.guard(game.clock, Infinity);
  return { game, gate, state: game.currentState, player: game.run.player };
};

const slay = ({ game, state }) => {
  for (let round = 0; round < 6 && !state.progress.cleared; round++) {
    state.enemies.forEach((enemy) => { if (enemy.alive && !enemy.intangible) DamageSystem.deal(null, enemy, { clock: game.clock, flat: enemy.hp }); });
    run(game, 1.2);
  }
  assert.equal(state.progress.cleared, true);
};

const pickAll = ({ game, state }) => {
  for (let i = 0; i < 40 && state.progress.pending > 0; i++) {
    run(game, 0.5);
    if (state.picker.active) ['Digit1', 'Enter'].forEach((key) => press(game, key));
    run(game, 0.1);
  }
  assert.equal(state.progress.pending, 0);
};

const takeDoor = ({ game, state, player }, index = 0) => {
  const { x, y } = state.doors[index];
  Object.assign(player, { x, y: y + player.radius });
  run(game, 0.1);
};

const useExit = ({ game, player }) => {
  Object.assign(player, DUNGEON_ROOM.exit);
  run(game, GATE_RULES.dwell.time + 0.2);
};

test('gates open from Challenger on, with a rank A gate always on Apex', () => {
  assert.equal(onDifficulty(1, 10).run.gates.open.length, 0);
  const challenger = onDifficulty(2, 30).run.gates.open;
  assert.equal(challenger.length, 1);
  assert.ok(['C', 'B'].includes(challenger[0].rank));
  const game = onDifficulty(3);
  const { open } = game.run.gates;
  assert.equal(open.length, 5);
  assert.ok(open.some((gate) => gate.rank === 'A'));
  open.forEach((gate) => {
    assert.equal(game.currentState.map.blocksCircle({ ...gate, radius: GATE_RULES.radius }), false);
    open.filter((other) => other !== gate).forEach((other) => assert.ok(Math.hypot(gate.x - other.x, gate.y - other.y) >= GATE_RULES.gateDistance));
  });
});

test('dungeon bosses on Apex have half the damage and 20% more HP, and other bosses keep theirs', () => {
  for (const id of ['matt', 'qyrie', 'terence', 'frank']) {
    assert.deepEqual(StatSystem.enemyScale(id, 80, 3), { hp: 1.2, damage: 0.5 });
    assert.deepEqual(StatSystem.enemyScale(id, 50, 2), { hp: 1, damage: 1 });
  }
  assert.deepEqual(StatSystem.enemyScale('moonTwin', 80, 3), { hp: 1, damage: 0.5 });
});

test('Apex: rank A is always level 75 and opens from level 70, rank S is always 90 and opens from 80, rank B follows the player to 60', () => {
  const rules = GATE_RULES.difficulties[3];
  const ranks = (level) => new Set(Array.from({ length: 300 }, () => GateSystem.pickRank({ open: [{ rank: 'A' }] }, rules, level)));
  assert.deepEqual([...ranks(69)].sort(), ['B']);
  assert.deepEqual([...ranks(79)].sort(), ['A', 'B']);
  assert.deepEqual([...ranks(80)].sort(), ['A', 'B', 'S']);
  assert.equal(GateSystem.pickRank({ open: [] }, rules, 69), 'B', 'no rank A is forced before level 70');
  assert.equal(GateSystem.pickRank({ open: [] }, rules, 70), 'A');
  assert.equal(GateBoard.levelFor('B', 50, 100), 51);
  for (const level of [50, 70, 85, 100]) {
    assert.equal(GateBoard.levelFor('B', Math.max(level, 60), 100), 60);
    assert.equal(GateBoard.levelFor('A', level, 100), 75);
    assert.equal(GateBoard.levelFor('S', level, 100), 90);
  }
});

test('an old save below level 70 loses its untouched rank A gate, but not one that was started', () => {
  const gate = (progress) => ({ rank: 'A', theme: 'violet', x: 0, y: 0, seed: 1, level: 58, ...(progress ? { progress } : {}) });
  const board = new GateBoard({ area: 'moonreach', open: [], waiting: [] });
  const [old, started] = [board.place(gate()), board.place(gate())];
  started.progress.floor = 2;
  const key = board.addExtra(gate());
  board.refreshLevels(55, 100, GATE_RULES.difficulties[3].from);
  assert.equal(board.find(old.id), null);
  assert.equal(board.find(started.id).level, 58);
  assert.equal(board.find(key.id).level, 58, 'a gate opened with a key stays as it was');
  assert.ok(board.isDue, 'another gate takes the place at once');
  const now = board.place({ ...gate(), level: 75 });
  board.refreshLevels(69, 100, GATE_RULES.difficulties[3].from);
  assert.equal(board.find(now.id).level, 75, 'losing a level does not close a new gate');
});

test('a low gate never costs more than half of its exp', () => {
  assert.equal(DungeonSpawner.gateShare(60, 100), 0.5);
  assert.equal(DungeonSpawner.gateShare(75, 100), 0.5);
});

test('dungeon exp is cut on Apex, and again for gates far below the player', () => {
  const { grace, perLevel, least } = DUNGEON_RULES.lowGate;
  assert.equal(DungeonSpawner.gateShare(60, 50), 1);
  assert.equal(DungeonSpawner.gateShare(60, 60 + grace), 1);
  assert.ok(Math.abs(DungeonSpawner.gateShare(60, 70 + grace) - (1 - perLevel * 10)) < 1e-9);
  assert.equal(DungeonSpawner.gateShare(60, 100), least);
  const { state, player, gate } = inside('B');
  gate.level = 60;
  player.level = 60;
  state.loadRoom();
  const chest = state.chestExp();
  const [enemy] = state.enemies;
  assert.ok(Math.abs(enemy.exp - StatSystem.killExp(enemy.tier, enemy.level, state.game.run.settings) * DUNGEON_RULES.expBonus * state.game.run.settings.dungeonExpShare) < 1e-6);
  player.level = 100;
  state.loadRoom();
  assert.ok(Math.abs(state.enemies[0].exp / enemy.exp - least) < 1e-9);
  assert.ok(Math.abs(state.chestExp() / chest - least) < 1e-9);
});

test('each cleared gate starts its own countdown, and an open gate starts none', () => {
  const board = new GateBoard();
  board.enterArea('moonreach', 3);
  const { slots } = GATE_RULES.difficulties[3];
  const gates = Array.from({ length: slots }, (_, index) => board.add({ rank: 'A', theme: 'violet', x: index, y: 0, seed: 1, level: 60 }));
  board.tick(GATE_RULES.respawn * 2);
  assert.deepEqual(board.waiting, []);
  board.clear(gates[0].id);
  board.tick(100);
  board.clear(gates[1].id);
  assert.deepEqual(board.waiting, [GATE_RULES.respawn - 100, GATE_RULES.respawn]);
});

test('gates never open behind scenery, and their text is drawn on top of it', (t) => {
  for (const difficulty of [2, 3]) {
    const game = onDifficulty(difficulty);
    const state = game.currentState;
    const { gates } = game.run;
    for (let round = 0; round < 12; round++) {
      gates.open.forEach((gate) => assert.equal(GateSystem.isHidden(gate, state.map.landscape.props), false));
      gates.open = [];
      gates.waiting = Array(GATE_RULES.difficulties[difficulty].slots).fill(0);
      for (let i = 0; i < 40 && gates.waiting.length > 0; i++) GateSystem.prototype.openGate.call(state.gates, state);
      assert.equal(gates.waiting.length, 0);
    }
    const [gate] = gates.open;
    Object.assign(game.run.player, { x: gate.x + 150, y: gate.y });
    state.camera.follow(game.run.player, state.map, 0);
    const order = [];
    t.mock.method(state.map, 'renderCanopy', () => order.push('scenery'));
    t.mock.method(state, 'renderPlayer', () => order.push('player'));
    const label = t.mock.method(GateRenderer, 'renderLabel', () => order.push('text'));
    state.render(game.ctx);
    assert.deepEqual(order.slice(0, 3), ['player', 'scenery', 'text']);
    label.mock.restore();
  }
});

test('standing in a gate enters it', () => {
  const game = onDifficulty(3);
  Object.assign(game.run.player, { x: game.run.gates.open[0].x, y: game.run.gates.open[0].y });
  run(game, GATE_RULES.dwell.time + 0.3);
  assert.equal(game.currentStateName, 'Dungeon');
});

test('every plan can be finished and only uses enemies of its rank', () => {
  for (const [rank, { rooms }] of Object.entries(DUNGEON_RANKS)) {
    for (let seed = 1; seed <= 25; seed++) {
      const plan = new DungeonPlan({ rank, seed, theme: Object.keys(DUNGEON_THEMES)[seed % 4] });
      assert.equal(plan.floors.length, rooms + 1);
      assert.deepEqual(plan.floors.at(-1), ['boss']);
      plan.floors.forEach((options, floor) => options.forEach((type, pick) => {
        const room = plan.room(floor, pick);
        assert.deepEqual(plan.room(floor, pick).enemies, room.enemies);
        room.enemies.forEach((spot) => {
          assert.equal(room.map.blocksCircle(spot), false, `${rank} ${seed} ${type} ${spot.kind}`);
          if (ENEMY_COSTS[spot.kind]) assert.ok(ENEMY_COSTS[spot.kind].ranks.includes(rank));
        });
      }));
    }
  }
});

test('dungeon enemies give 1.2x the exp of the same enemy outside on Challenger', () => {
  const game = onDifficulty(2, 50);
  const enemy = DungeonSpawner.create('elite', { x: 0, y: 0 }, 50, game.run);
  const outside = game.states.Map.spawner.createEnemy('elite', { x: 0, y: 0 }, 50);
  assert.ok(Math.abs(enemy.exp / outside.exp - DUNGEON_RULES.expBonus) < 0.02);
});

const toBoss = ({ gate, state }) => {
  const { rooms } = DUNGEON_RANKS[gate.rank];
  Object.assign(gate.progress, { floor: rooms, picks: Array(rooms + 1).fill(0), cleared: false, fallen: [], looted: false });
  state.loadRoom();
  state.intro = null;
};

test('there is no way out before the boss falls, and then a portal opens that ends the blessings', () => {
  const visit = inside();
  const { game, gate, state, player } = visit;
  useExit(visit);
  assert.equal(game.currentStateName, 'Dungeon', 'with enemies left');
  slay(visit);
  pickAll(visit);
  useExit(visit);
  run(game, 3);
  assert.equal(game.currentStateName, 'Dungeon', 'in a cleared room');
  assert.equal(state.exitOpening, 0);
  assert.equal(Object.values(gate.progress.held).reduce((sum, count) => sum + count, 0), 1);
  takeDoor(visit);
  assert.equal(gate.progress.floor, 1);
  toBoss(visit);
  useExit(visit);
  assert.equal(game.currentStateName, 'Dungeon', 'during the boss fight');
  const heard = [];
  const { sound } = state;
  state.sound = (name, options) => { heard.push(name); return sound.call(state, name, options); };
  Object.assign(player, DUNGEON_ROOM.spawn);
  slay(visit);
  run(game, 3);
  assert.equal(state.exitOpening, 1);
  assert.equal(heard.filter((name) => name === 'portalOpen').length, 1);
  useExit(visit);
  assert.equal(game.currentStateName, 'Map');
  assert.equal(player.blessings, null);
  assert.equal(player.modifiers?.some(({ source }) => Object.values(BLESSINGS).some(({ name }) => name.standard === source)) ?? false, false);
  assert.ok(Math.hypot(player.x - gate.x, player.y - gate.y) < 200);
});

test('leaving the world or closing the game anywhere in a dungeon comes back to the same room', () => {
  const moments = {
    fighting: () => {},
    choosing: (visit) => { slay(visit); run(visit.game, 2); assert.ok(visit.state.picker.active); },
    cleared: (visit) => { slay(visit); pickAll(visit); },
    'next room': (visit) => { slay(visit); pickAll(visit); takeDoor(visit); },
    'boss intro': (visit) => { toBoss(visit); visit.state.loadRoom(); assert.ok(visit.state.intro); },
    boss: (visit) => { toBoss(visit); run(visit.game, 1); },
    yard: (visit) => { visit.game.openYard({ id: 'combo', page: 0 }); },
  };
  for (const [name, prepare] of Object.entries(moments)) {
    for (const leave of [(game) => game.exitRun(true), (game) => { game.saveRun(); game.exitRun(false); }]) {
      const visit = inside('B', { classId: 'katana' });
      prepare(visit);
      const { floor, cleared } = visit.gate.progress;
      Object.assign(visit.player, { x: 700, y: 640 });
      leave(visit.game);
      assert.equal(visit.game.currentStateName, 'Menu', name);
      assert.equal(visit.game.continueRun(1), true);
      assert.equal(visit.game.currentStateName, 'Dungeon', name);
      const { progress, player } = visit.game.currentState;
      assert.deepEqual([progress.floor, progress.cleared], [floor, cleared], name);
      assert.ok(Math.hypot(player.x - 700, player.y - 640) < 1, name);
      Object.assign(player, DUNGEON_ROOM.exit);
      player.guard(visit.game.clock, Infinity);
      run(visit.game, GATE_RULES.dwell.time + 0.2);
      assert.equal(visit.game.currentStateName, 'Dungeon', name);
    }
  }
});

test('a save with the boss down but the room not cleared yet still names it and opens the way out', () => {
  const visit = inside();
  const { game, state, gate } = visit;
  toBoss(visit);
  const { name } = state.boss.tier;
  gate.progress.fallen = [0];
  state.enemies = [];
  game.exitRun(true);
  game.continueRun(1);
  const back = game.currentState;
  const said = [];
  back.banner.show = (text) => said.push(text);
  run(game, 3);
  assert.ok(said.some((text) => text.startsWith(name)), said.join());
  assert.equal(back.exitOpening, 1);
});

test('coming back after the boss fell finds the portal open', () => {
  const visit = inside();
  const { game } = visit;
  toBoss(visit);
  slay(visit);
  game.exitRun(true);
  game.continueRun(1);
  assert.equal(game.currentStateName, 'Dungeon');
  assert.equal(game.currentState.exitOpening, 1);
  useExit({ game, player: game.run.player });
  assert.equal(game.currentStateName, 'Map');
});

for (const [rank, crystal] of [['A', 'octaCrystal'], ['S', 'pentaCrystal'], ['B', null]]) {
  test(`beating a rank ${rank} dungeon closes the gate and gives ${crystal ?? 'no crystal'}`, () => {
    const visit = inside(rank);
    const { game, gate, state, player } = visit;
    const before = { octaCrystal: player.inventory.count('octaCrystal'), pentaCrystal: player.inventory.count('pentaCrystal') };
    Object.assign(gate.progress, { floor: DUNGEON_RANKS[rank].rooms, picks: Array(DUNGEON_RANKS[rank].rooms + 1).fill(0) });
    state.loadRoom();
    assert.deepEqual(state.enemies.map((enemy) => enemy.tierId), [DUNGEON_THEMES[gate.theme].boss]);
    slay(visit);
    run(game, 2);
    useExit(visit);
    assert.equal(game.currentStateName, 'Map');
    assert.equal(game.run.gates.find(gate.id), null);
    for (const id of Object.keys(before)) assert.equal(player.inventory.count(id) - before[id], id === crystal ? 1 : 0, id);
    assert.equal(game.run.gates.open.length, GATE_RULES.difficulties[3].slots - 1);
    game.run.gates.tick(GATE_RULES.respawn);
    game.currentState.enemies = [];
    run(game, 1.5);
    assert.equal(game.run.gates.open.length, GATE_RULES.difficulties[3].slots);
  });
}

test('falling in a dungeon resets its rooms but keeps the gate', () => {
  const visit = inside();
  const { game, gate, state, player } = visit;
  slay(visit);
  pickAll(visit);
  takeDoor(visit);
  player.invincibleUntil = -Infinity;
  DamageSystem.deal(null, player, { clock: game.clock, flat: player.hp * 50 });
  player.hp = 0;
  run(game, 8);
  assert.deepEqual(gate.progress, GateBoard.freshProgress());
  const saved = JSON.parse(storage.get(`${slotKeyPrefix}1`));
  assert.equal(saved.gates.open.find(({ id }) => id === gate.id).progress.floor, 0);
  assert.ok(state);
});

test('a save inside a dungeon returns to the same room, enemies and blessings', () => {
  const visit = inside();
  const { game, gate, state } = visit;
  slay(visit);
  pickAll(visit);
  takeDoor(visit);
  const [hurt] = state.enemies;
  if (hurt) hurt.hp = Math.round(hurt.maxHp / 2);
  const { held } = gate.progress;
  const kinds = state.enemies.map((enemy) => enemy.tierId);
  game.saveRun();
  game.exitRun(false);
  assert.equal(game.continueRun(1), true);
  assert.equal(game.currentStateName, 'Dungeon');
  const back = game.currentState;
  assert.equal(back.progress.floor, 1);
  assert.deepEqual(back.progress.held, held);
  assert.deepEqual(back.enemies.map((enemy) => enemy.tierId), kinds);
  if (hurt) assert.ok(Math.abs(back.enemies[0].hp / back.enemies[0].maxHp - 0.5) < 0.1);
});

test('enemies saved far outside a dungeon room return inside it', () => {
  const { game } = inside();
  game.saveRun();
  const key = `${slotKeyPrefix}1`;
  const data = JSON.parse(storage.get(key));
  assert.ok(data.snapshot.dungeon.enemies.length > 0);
  data.snapshot.dungeon.enemies.forEach((enemy) => Object.assign(enemy, { x: 1e12, y: -1e12 }));
  storage.set(key, JSON.stringify(data));
  game.exitRun(false);
  assert.equal(game.continueRun(1), true);
  assert.equal(game.currentStateName, 'Dungeon');
  const { enemies, map } = game.currentState;
  assert.ok(enemies.length > 0);
  enemies.forEach(({ x, y, radius }) => assert.equal(map.blocksEntity({ x, y, radius: radius - 1 }), false));
});

test('broken gate data in a save is dropped', () => {
  const board = new GateBoard({ area: 'x', open: [null, { id: 1 }, { id: 2, rank: 'Z' }, { id: 3, rank: 'A', theme: 'frost', x: 1, y: 2, seed: 4, level: 70, progress: { floor: 99 } }], waiting: ['a', 5] });
  assert.equal(board.open.length, 1);
  assert.equal(board.open[0].progress.floor, 0);
  assert.deepEqual(board.waiting, [5]);
  assert.equal(new GateBoard('no').open.length, 0);
  assert.ok(SaveSystem);
});

test('prizes are given once: treasure, spring and captive', () => {
  for (const type of ['treasure', 'rest', 'captive']) {
    const visit = inside('S');
    const { game, gate, state, player } = visit;
    state.plan.floors[1] = [type];
    Object.assign(gate.progress, { floor: 1, picks: [0, 0] });
    state.loadRoom();
    if (type === 'captive') slay(visit);
    else run(game, 0.1);
    player.hp = player.maxHp * 0.2;
    Object.assign(player, DUNGEON_ROOM.prize);
    run(game, 0.1);
    assert.equal(gate.progress.looted, true, type);
    if (type === 'rest') assert.ok(player.hp >= player.maxHp * 0.69);
    if (type === 'treasure') assert.ok(state.drops.drops.length > 0);
    if (type === 'captive') assert.equal(gate.progress.pending, 2);
    const { hp } = player;
    run(game, 0.1);
    if (type === 'rest') assert.ok(player.hp <= hp * 1.02);
  }
});

const duel = (kind, distance = 60) => {
  const visit = inside();
  const { game, state, player } = visit;
  Object.assign(player, { x: 720, y: 450 });
  const enemy = DungeonSpawner.create(kind, { x: 720 + distance, y: 450 }, 80, game.run);
  state.enemies = [enemy];
  return { ...visit, enemy };
};

test('a Shieldbearer blocks from the front, not from behind, and a heavy breaks the shield', () => {
  const { game, state, player, enemy } = duel('shieldbearer');
  enemy.time = game.clock;
  const hit = (attackType) => CombatSystem.resolveHit(player, enemy, { attackType, clock: game.clock, world: state }).outcome;
  enemy.angle = Math.PI;
  assert.equal(hit('normal'), 'blocked');
  enemy.angle = 0;
  assert.equal(hit('normal'), 'hit');
  enemy.angle = Math.PI;
  assert.equal(hit('heavy'), 'hit');
  assert.equal(hit('normal'), 'hit');
});

test('a Bomber blows itself up and hurts its allies', () => {
  const { game, state, enemy } = duel('bomber', 100);
  const ally = DungeonSpawner.create('elite', { x: enemy.x + 50, y: enemy.y }, 80, game.run);
  state.enemies.push(ally);
  for (let i = 0; i < 40 && enemy.alive; i++) run(game, 0.25);
  assert.equal(enemy.alive, false);
  assert.ok(ally.hp < ally.maxHp);
});

test('a Mender heals wounded allies, and a stun stops it', () => {
  const { game, state, enemy } = duel('mender', 300);
  const ally = DungeonSpawner.create('shieldbearer', { x: enemy.x + 60, y: enemy.y }, 80, game.run);
  state.enemies.push(ally);
  ally.hp = ally.maxHp * 0.3;
  for (let i = 0; i < 40 && !enemy.channeling; i++) run(game, 0.25);
  assert.ok(enemy.channeling);
  enemy.startStun(game.clock, 0.5);
  run(game, 0.2);
  assert.equal(enemy.channeling, false);
  assert.ok(ally.hp <= ally.maxHp * 0.31);
  for (let i = 0; i < 80 && ally.hp < ally.maxHp * 0.35; i++) run(game, 0.25);
  assert.ok(ally.hp > ally.maxHp * 0.35);
});

test('a Burrower cannot be hit underground and comes up near the player', () => {
  const { game, state, player, enemy } = duel('burrower', 220);
  for (let i = 0; i < 200 && !enemy.burrowed; i++) run(game, 0.05);
  assert.ok(enemy.burrowed);
  const { outcome } = CombatSystem.resolveHit(player, enemy, { attackType: 'normal', clock: game.clock, world: state });
  assert.notEqual(outcome, 'hit');
  for (let i = 0; i < 200 && enemy.burrowed; i++) run(game, 0.05);
  assert.equal(enemy.burrowed, false);
  assert.ok(Math.hypot(enemy.x - player.x, enemy.y - player.y) < 220);
});

test('a Splitter leaves spawnlings that give no exp', () => {
  const { game, state, enemy } = duel('splitter', 200);
  DamageSystem.deal(null, enemy, { clock: game.clock, flat: enemy.hp });
  run(game, 0.1);
  assert.ok(state.enemies.length >= 2);
  state.enemies.forEach((minion) => {
    assert.equal(minion.tierId, 'spawnling');
    assert.equal(minion.exp, 0);
  });
});

test('a Summoner never has more helpers than its limit', () => {
  const { game, state, enemy } = duel('summoner', 400);
  let most = 0;
  for (let i = 0; i < 120; i++) {
    run(game, 0.25);
    most = Math.max(most, enemy.brood(state));
  }
  assert.ok(most > 0 && most <= DUNGEON_TIERS.summoner.call.max);
});

test('blessings stack to their limit, change stats and save from one deadly hit', () => {
  const { game, state, gate, player } = inside();
  const { blessings } = state;
  const damage = player.stat('damage');
  for (let i = 0; i < 9; i++) blessings.add('keenEdge');
  assert.equal(gate.progress.held.keenEdge, BLESSINGS.keenEdge.max);
  assert.ok(player.stat('damage') > damage * 1.25);
  blessings.add('secondDawn');
  player.invincibleUntil = -Infinity;
  DamageSystem.deal(null, player, { clock: game.clock, flat: player.hp * 50, world: state });
  assert.ok(player.alive && player.hp > 0);
  assert.equal(gate.progress.dawnUsed, true);
  assert.equal(blessings.count('secondDawn'), 0);
  for (let i = 0; i < 60; i++) {
    gate.progress.offers = i;
    const offers = blessings.offer(gate.seed);
    assert.equal(new Set(offers).size, 3);
    assert.ok(!offers.includes('keenEdge') && !offers.includes('secondDawn') && !offers.includes('overflow'));
  }
});

test('three Octa Crystals open the final class at level 75', () => {
  const game = onDifficulty(3, 80);
  const { player } = game.run;
  player.setPath(['knight', 'paladin'], 4);
  const { item, cost } = CONFIG.classUpgrades.final;
  player.inventory.add(item, cost - 1);
  assert.equal(ClassSystem.requirement(player).label, 'Needs 3 Octa Crystals');
  player.inventory.add(item, 1);
  assert.equal(ClassSystem.upgrade(player, 'knight', { enemies: [] }, game.clock), true);
  assert.deepEqual(player.path, ['knight', 'paladin', 'dawnbringer']);
  assert.equal(player.inventory.count(item), 0);
  assert.ok(player.ultimate);
});

test('random play through every rank never throws', () => {
  for (const rank of Object.keys(DUNGEON_RANKS)) {
    const visit = inside(rank, { classId: rank === 'A' ? 'ranged' : 'melee' });
    const { game, gate, state } = visit;
    for (let floor = 0; floor <= DUNGEON_RANKS[rank].rooms; floor++) {
      run(game, 3);
      if (!state.progress.cleared) slay(visit);
      pickAll(visit);
      if (floor < DUNGEON_RANKS[rank].rooms) takeDoor(visit, state.doors.length - 1);
    }
    assert.equal(GateBoard.isBeaten(gate), true);
    run(game, 2);
    useExit(visit);
    assert.equal(game.currentStateName, 'Map');
  }
});

test('pointing at a crystal at the top of the character screen names it, and every crystal has a description and a source', () => {
  const bar = new CrystalBar();
  const right = CONFIG.canvas.width;
  const labels = bar.labels(right);
  assert.deepEqual(labels.map(({ item }) => item.id).sort(), Object.keys(CRYSTAL_TEXT).sort());
  const point = ({ x, y }, pressed = false) => bar.update({ mouse: { x, y }, wasPressed: () => pressed }, right);
  for (const { item, x, y, width, height } of labels) {
    point({ x: x + width / 2, y: y + height / 2 });
    assert.equal(bar.shown, item);
  }
  point({ x: 230, y: 300 });
  assert.equal(bar.shown, null);
  const [{ item, x, y }] = labels;
  point({ x: x + 2, y: y + 2 }, true);
  point({ x: 230, y: 300 });
  assert.equal(bar.shown, item, 'a tap keeps the details open');
  point({ x: 230, y: 300 }, true);
  assert.equal(bar.shown, null);
});

test('the Class page offers the final class once the second one is owned', () => {
  const { currentState: state, run: { player } } = onDifficulty(3, 80);
  player.setPath(['knight', 'paladin'], 4);
  const tab = new ClassTab({ id: 'class', label: 'Class' });
  tab.onOpen({ player });
  assert.equal(tab.targetName(player), 'Dawnbringer');
  assert.equal(tab.status(player, tab.lockFor(player, state)).label, 'Needs 3 Octa Crystals');
  player.setPath(['knight', 'paladin', 'dawnbringer'], 4);
  tab.onOpen({ player });
  assert.equal(tab.targetName(player), null);
});
