import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { CONFIG } from '../data/config.js';
import { SOUNDS } from '../data/sounds.js';
import { ZEN_KITS } from '../data/zen.js';
import { ZEN_SKILLS } from '../data/zenSkills.js';
import { BossBrain } from '../ai/BossBrain.js';
import { Boss } from '../entities/Boss.js';
import { GroundHazard } from '../entities/dungeon/GroundHazard.js';
import { FrostArt } from '../render/bosses/FrostArt.js';
import { MoonArt } from '../render/bosses/MoonArt.js';
import { RootArt } from '../render/bosses/RootArt.js';
import { SwapArt } from '../render/zen/SwapArt.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { ClearSpot } from '../ui/ClearSpot.js';
import { SurgeRing } from '../ui/SurgeRing.js';

const CLASS_IDS = ['melee', 'ranged', 'summon', 'mage', 'katana'];
const { grasp, chain, rally, swap, friends, surge } = ZEN_SKILLS;
const SHARES = CONFIG.damage.multipliers;
const place = (entity, x, y) => Object.assign(entity, { x, y });
const near = (value, expected, slack = 0.02) => assert.ok(Math.abs(value - expected) < slack, `${value} instead of ${expected}`);
const until = (game, ready, seconds = 12) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) game.update();
  assert.ok(ready(), 'never happened');
};
const total = (hits) => hits.reduce((sum, hit) => sum + hit, 0);

const arena = (classId = 'melee', seed = 1) => {
  const visit = zenRoom(3, { classId, seed });
  const { boss, player } = visit;
  const hits = [];
  const { takeDamage } = player;
  player.takeDamage = function (amount, ...rest) {
    hits.push(amount / (DamageSystem.calculate(boss, player, 'normal') * (player.passive?.damageTaken() ?? 1)));
    takeDamage.call(this, amount, ...rest);
    if (this.immortal !== false) this.hp = this.maxHp;
  };
  return { ...visit, hits };
};

const cast = ({ boss, player, game, state }, id, zen = [640, 300], me = [640, 520]) => {
  boss.brain.surgeAt = Infinity;
  boss.brain.restUntil = Infinity;
  until(game, () => boss.state === 'chasing' && game.clock > boss.dormantUntil && !player.isStaggered(game.clock) && !player.captor);
  place(boss, ...zen);
  place(player, ...me);
  boss.brain.refocus(player);
  boss.brain.rest = () => { boss.brain.combo = null; boss.brain.restUntil = Infinity; };
  boss.brain.combo = { intent: 'test', suits: [], moves: [id] };
  boss.brain.step = 0;
  boss.faceToward(player);
  boss.perform(id, 0, state);
};
const land = ({ boss, game }) => until(game, () => boss.state !== 'windup');
const dash = ({ game }, key) => {
  game.input.keysDown.add(key);
  press(game, 'Mouse2');
  run(game, 0.05);
  game.input.keysDown.clear();
};
const aim = ({ game, state }, point) => Object.assign(game.input.mouse, state.camera.worldToScreen(point));
const attack = (visit, frame) => {
  const { boss, game } = visit;
  aim(visit, boss);
  if (frame % 6 === 0) press(game, 'Mouse0');
  if (frame % 6 === 3) game.input.mouse.buttons.delete('Mouse0');
  game.update();
};
const touchesWall = ({ map }, { x, y, radius }) => Math.min(x, y, map.width - x, map.height - y) < radius + CONFIG.feel.forcedMoveProbeStep + 1;

test('only Apex Zen has the six skills, and none of them is ever feinted', () => {
  const ids = ['grasp', 'chain', 'rally', 'swap', 'friends', 'surge'];
  for (const difficulty of [1, 2]) ids.forEach((id) => assert.equal(new Boss(0, 0, difficulty).moves[id], undefined));
  const { moves } = new Boss(0, 0, 3);
  ids.forEach((id) => assert.ok(moves[id].windup > 0, id));
  const steps = [...ZEN_KITS[3].combos, ...Object.values(ZEN_KITS[3].punish).flat()].flatMap((combo) => [...combo.moves, ...(combo.twist ?? [])]).map((step) => BossBrain.entry(step).move);
  ids.filter((id) => id !== 'surge').forEach((id) => assert.ok(steps.includes(id), id));
  for (const id of ids) {
    const visit = arena();
    const { boss, game, player, state } = visit;
    cast(visit, 'slash');
    until(game, () => boss.state === 'chasing');
    boss.brain.feint.roll = () => true;
    boss.brain.restUntil = 0;
    boss.brain.begin({ intent: 'test', suits: [], moves: [id] });
    place(player, boss.x, boss.y + 180);
    until(game, () => boss.state === 'windup');
    assert.equal(boss.moveId, id);
    assert.equal(boss.feintCancelAt, null, id);
  }
});

test('Grasp grabs, holds and throws the player into a wall, and both halves add up to one red hit', () => {
  for (const classId of CLASS_IDS) {
    for (const [zen, me] of [[[640, 300], [640, 520]], [[90, 90], [250, 200]], [[1200, 640], [1010, 660]], [[640, 660], [500, 690]]]) {
      const visit = arena(classId);
      const { boss, game, player, state, hits } = visit;
      cast(visit, 'grasp', zen, me);
      land(visit);
      assert.equal(player.captor?.held?.player, player);
      const from = game.clock;
      while (player.captor) {
        game.update();
        assert.equal(state.map.blocksCircle({ x: player.x, y: player.y, radius: player.radius - 1 }), false);
        assert.ok(game.clock - from < 2, 'held too long');
      }
      assert.ok(touchesWall(state, player), 'not at a wall');
      assert.equal(hits.length, 2);
      near(total(hits), SHARES.red);
      assert.ok(player.isStaggered(game.clock));
      assert.equal(boss.alive, true);
    }
  }
});

test('a dash avoids Grasp and counts as dodging a red attack', () => {
  const visit = arena();
  const { boss, game, player, hits } = visit;
  cast(visit, 'grasp');
  until(game, () => boss.hitAt - boss.time < 0.08);
  dash(visit, 'KeyD');
  land(visit);
  run(game, 0.5);
  assert.equal(player.captor, null);
  assert.deepEqual(hits, []);
  assert.equal(player.counters.dodges.red, 1);
});

test('Space on the closing ring breaks free and stuns Zen, and pressing early wastes the only try', () => {
  for (const classId of CLASS_IDS) {
    const visit = arena(classId);
    const { boss, game, player, hits } = visit;
    cast(visit, 'grasp');
    land(visit);
    until(game, () => player.captor.held.cued);
    run(game, 0.2);
    press(game, 'Space');
    game.update();
    assert.equal(player.captor, null);
    assert.equal(boss.state, 'staggered');
    near(boss.staggerEndsAt - boss.time, grasp.free.stun, 0.05);
    run(game, 1.5);
    assert.equal(hits.length, 1);

    cast(visit, 'grasp');
    land(visit);
    run(game, 0.15);
    press(game, 'Space');
    game.update();
    until(game, () => player.captor.held?.cued);
    press(game, 'Space');
    game.update();
    assert.ok(player.captor);
    until(game, () => !player.captor);
    assert.equal(hits.length, 3);
  }
});

test('a held player cannot attack, dash, use skills or heal their way out', () => {
  for (const classId of CLASS_IDS) {
    const visit = arena(classId);
    const { boss, game, player } = visit;
    cast(visit, 'grasp');
    land(visit);
    const { hp } = boss;
    player.ultimate.charge = 1;
    for (const key of ['Mouse0', 'Mouse2', 'KeyE', 'KeyQ']) {
      press(game, key);
      game.update();
      assert.ok(player.captor, key);
    }
    game.input.mouse.buttons.clear();
    assert.equal(boss.hp, hp);
    assert.ok(!game.currentState.ultimateScene);
    until(game, () => !player.captor);
  }
});

test('the player is always let go when Zen is stunned or beaten, or when the player falls', () => {
  const endings = {
    stun: ({ boss, game }) => boss.applyStagger(game.clock, 0.5, { type: 'heavy' }),
    defeat: ({ boss, game, player, state }) => DamageSystem.deal(player, boss, { clock: game.clock, flat: boss.hp, world: state }),
    fall: ({ boss, game, player, state }) => { player.immortal = false; DamageSystem.deal(boss, player, { clock: game.clock, flat: player.hp, world: state }); },
  };
  for (const id of ['grasp', 'chain']) {
    for (const [name, end] of Object.entries(endings)) {
      const visit = arena();
      const { boss, game, player } = visit;
      cast(visit, id);
      until(game, () => player.captor);
      run(game, 0.1);
      end(visit);
      run(game, 0.05);
      assert.ok(!player.alive || player.captor === null, `${id} ${name}`);
      assert.equal(boss.script, null, `${id} ${name}`);
      assert.equal(boss.weakPoint, null, `${id} ${name}`);
    }
  }
});

test('saving while held loads a free player and a ready Zen', () => {
  const visit = arena();
  const { game, player } = visit;
  cast(visit, 'grasp');
  until(game, () => player.captor);
  run(game, 0.3);
  game.saveRun();
  game.exitRun(false);
  assert.equal(game.continueRun(1), true);
  const { boss, player: loaded } = game.currentState;
  assert.equal(loaded.captor, null);
  assert.equal(boss.script, null);
  run(game, 6);
  assert.ok(boss.alive);
});

test('the chain drags the player to Zen, and the hook and the slash add up to one red hit', () => {
  for (const classId of CLASS_IDS) {
    const visit = arena(classId);
    const { boss, game, player, hits } = visit;
    cast(visit, 'chain', [640, 120], [640, 620]);
    land(visit);
    assert.equal(player.captor?.hooked?.player, player);
    until(game, () => boss.state === 'windup');
    assert.equal(player.captor, null);
    near(Math.hypot(player.x - boss.x, player.y - boss.y), boss.radius + player.radius + chain.pull.gap, 1);
    land(visit);
    near(total(hits), SHARES.red);
  }
});

test('any hit on Zen while he pulls or winds up the slash breaks the chain and stuns him', () => {
  for (const classId of CLASS_IDS) {
    for (const wait of [0, 0.25]) {
      const visit = arena(classId);
      const { boss, game, player, hits } = visit;
      cast(visit, 'chain', [640, 120], [640, 620]);
      until(game, () => player.captor);
      aim(visit, boss);
      run(game, wait);
      for (let frame = 0; frame < 90 && boss.state !== 'staggered'; frame++) attack(visit, frame);
      assert.equal(boss.state, 'staggered', `${classId} ${wait}`);
      near(boss.staggerEndsAt - boss.time, chain.broken.stun, 0.05);
      assert.equal(player.captor, null);
      near(total(hits), SHARES.red * chain.share);
    }
  }
});

test('a hooked player cannot walk or dash away, and is free as soon as the pull ends', () => {
  const visit = arena();
  const { boss, game, player, hits } = visit;
  cast(visit, 'chain', [640, 120], [640, 620]);
  until(game, () => player.captor);
  const charges = player.dashCharges;
  dash(visit, 'KeyS');
  assert.equal(player.dashCharges, charges);
  assert.ok(player.captor);
  until(game, () => boss.state === 'windup');
  until(game, () => boss.hitAt - boss.time < 0.08);
  dash(visit, 'KeyS');
  land(visit);
  near(total(hits), SHARES.red * chain.share);
});

test('dashing sideways avoids the chain', () => {
  const visit = arena();
  const { boss, game, player, hits } = visit;
  cast(visit, 'chain', [640, 120], [640, 520]);
  until(game, () => boss.hitAt - boss.time < 0.1);
  dash(visit, 'KeyD');
  land(visit);
  run(game, 0.3);
  assert.equal(player.captor, null);
  assert.deepEqual(hits, []);
});

const volley = ({ boss, game, player, state }, returns = Infinity) => {
  const speeds = [];
  let sent = 0;
  for (let i = 0; i < 60 * 20 && boss.state === 'busy'; i++) {
    const orb = state.projectiles.find(({ flight }) => flight);
    if (orb?.hits === 'player' && orb.remaining < 0.15 && !player.defend && sent < returns) {
      speeds.push(orb.flight.time);
      press(game, 'Space');
      sent++;
    }
    game.update();
  }
  return { sent, speeds };
};

test('winning the rally hurts and stuns Zen, takes one more return below half HP, and the orb speeds up', () => {
  for (const classId of CLASS_IDS) {
    for (const [phase, share] of [[1, 1], [2, 0.45]]) {
      const visit = arena(classId);
      const { boss, player, hits } = visit;
      boss.hp = boss.maxHp * share;
      cast(visit, 'rally', [640, 120], [640, 620]);
      land(visit);
      const { hp } = boss;
      const { sent, speeds } = volley(visit);
      assert.equal(sent, rally.returns[phase - 1] + 1);
      speeds.slice(1).forEach((time, index) => assert.ok(time < speeds[index]));
      assert.equal(boss.state, 'staggered');
      near(boss.staggerEndsAt - boss.time, rally.win.stun, 0.05);
      near((hp - boss.hp) / DamageSystem.calculate(player, boss, 'normal'), SHARES.parry * rally.win.multiplier * (1 + (player.passive?.bonus ?? 0)), 0.05);
      assert.deepEqual(hits, []);
    }
  }
});

test('missing the orb costs one gold hit and ends the rally, and a dash lets it fly past', () => {
  const missed = arena();
  cast(missed, 'rally', [640, 120], [640, 620]);
  land(missed);
  volley(missed, 1);
  assert.equal(missed.hits.length, 1);
  near(missed.hits[0], SHARES.gold);
  assert.equal(missed.boss.awaiting, false);

  const visit = arena();
  const { boss, game, state, hits } = visit;
  cast(visit, 'rally', [640, 120], [640, 520]);
  land(visit);
  const orb = state.projectiles.find(({ flight }) => flight);
  until(game, () => orb.remaining < 0.08);
  dash(visit, 'KeyD');
  until(game, () => !orb.alive, 3);
  assert.deepEqual(hits, []);
  assert.equal(boss.awaiting, false);
  assert.notEqual(boss.state, 'staggered');
});

test('a stunned Zen cannot return the orb', () => {
  const visit = arena();
  const { boss, game, player, state } = visit;
  cast(visit, 'rally', [640, 120], [640, 620]);
  land(visit);
  const orb = state.projectiles.find(({ flight }) => flight);
  until(game, () => orb.remaining < 0.15);
  press(game, 'Space');
  until(game, () => orb.hits === 'enemies');
  boss.applyStagger(game.clock, 2, { type: 'heavy' });
  const { hp } = boss;
  until(game, () => !orb.alive, 3);
  assert.ok(boss.hp < hp);
  assert.equal(player.alive, true);
});

test('Swap trades places, and the blast left behind is one normal hit that moving away avoids', () => {
  for (const classId of CLASS_IDS) {
    for (const stays of [true, false]) {
      const visit = arena(classId);
      const { boss, game, player, hits } = visit;
      cast(visit, 'swap', [400, 200], [860, 500]);
      land(visit);
      near(Math.hypot(player.x - 400, player.y - 200), 0, 2);
      near(Math.hypot(boss.x - 860, boss.y - 500), 0, 2);
      run(game, 0.15);
      if (!stays) game.input.keysDown.add('KeyA');
      run(game, swap.blast.delay);
      game.input.keysDown.clear();
      near(total(hits), stays ? SHARES.normal : 0);
    }
  }
});

test('Swap keeps both inside the room, even from a corner or during a dash', () => {
  for (const [zen, me] of [[[70, 70], [1250, 690]], [[1210, 650], [30, 30]], [[640, 70], [640, 690]]]) {
    const visit = arena();
    const { boss, game, player, state } = visit;
    cast(visit, 'swap', zen, me);
    until(game, () => boss.hitAt - boss.time < 0.05);
    press(game, 'Mouse2');
    land(visit);
    for (let i = 0; i < 60; i++) {
      [boss, player].forEach((entity) => assert.equal(state.map.blocksCircle({ x: entity.x, y: entity.y, radius: entity.radius - 1 }), false));
      game.update();
    }
  }
});

test('each friend is called once before any comes back, strikes once and leaves nothing behind', () => {
  const visit = arena();
  const { boss, game, state, hits } = visit;
  const obstacles = state.map.obstacles.length;
  const seen = [];
  const kinds = { matt: 'red', qyrie: 'gold', terence: 'normal', frank: 'gold' };
  for (let i = 0; i < 8; i++) {
    hits.length = 0;
    cast(visit, 'friends', [640, 160], [640, 420]);
    land(visit);
    const { echo } = boss.skills.friends;
    seen.push(echo.friend.tierId);
    until(game, () => echo.landed);
    until(game, () => !echo.alive);
    run(game, 0.1);
    assert.equal(hits.length, 1, `${echo.friend.tierId} hit ${hits.length} times`);
    near(hits[0], SHARES[kinds[echo.friend.tierId]]);
    assert.deepEqual(boss.hazards, []);
    assert.equal(boss.skills.friends.echo, null);
    assert.equal(state.enemies.length, 1);
    assert.equal(state.map.obstacles.length, obstacles);
    assert.equal(state.projectiles.length, 0);
    run(game, 1);
  }
  for (const round of [seen.slice(0, 4), seen.slice(4)]) assert.deepEqual([...round].sort(), friends.calls.map(({ id }) => id).sort());
});

test('Zen holds back until his friend has struck, and calls friends only below half HP', () => {
  const visit = arena();
  const { boss, game } = visit;
  cast(visit, 'friends', [640, 160], [640, 420]);
  land(visit);
  boss.brain.restUntil = 0;
  boss.brain.begin({ intent: 'test', suits: [], moves: ['slash'] });
  const { echo } = boss.skills.friends;
  while (!echo.landed) {
    assert.notEqual(boss.state, 'windup');
    game.update();
  }
  ZEN_KITS[3].combos.filter(({ moves, twist = [] }) => [...moves, ...twist].includes('friends')).forEach(({ phase }) => assert.equal(phase, 2));
});

test('parrying a friend hurts Zen, and a friend disappears with him', () => {
  const visit = arena();
  const { boss, game, player, state } = visit;
  boss.skills.friends.waiting = [friends.calls.find(({ id }) => id === 'qyrie')];
  cast(visit, 'friends', [640, 160], [640, 420]);
  land(visit);
  const { echo } = boss.skills.friends;
  const { hp } = boss;
  until(game, () => echo.friend.state === 'windup' && echo.friend.hitAt - echo.friend.time < 0.15);
  press(game, 'Space');
  until(game, () => boss.hp < hp, 1);
  near((hp - boss.hp) / DamageSystem.calculate(player, boss, 'normal'), SHARES.parry, 0.05);

  run(game, 2);
  cast(visit, 'friends', [640, 160], [640, 420]);
  land(visit);
  DamageSystem.deal(player, boss, { clock: game.clock, flat: boss.hp, world: state });
  run(game, 0.1);
  assert.equal(boss.alive, false);
  assert.deepEqual(boss.hazards, []);
  assert.equal(boss.skills.friends.echo, null);
});

test('Collapse warns for 2.2 seconds, cannot be dashed, and the blast and the wall add up to one blue hit', () => {
  for (const classId of CLASS_IDS) {
    const visit = arena(classId);
    const { boss, game, player, state, hits } = visit;
    cast(visit, 'surge', [640, 200], [640, 560]);
    const from = boss.time;
    assert.equal(boss.surge.left, 3);
    until(game, () => boss.surge.progress === 1);
    near(boss.time - from, 2.2);
    until(game, () => boss.hitAt - boss.time < 0.05);
    dash(visit, 'KeyD');
    land(visit);
    until(game, () => !player.captor);
    near(total(hits), SHARES.blue);
    assert.ok(touchesWall(state, player));
    assert.ok(game.clock > 0);
  }
});

test('three normal hits break Collapse in time for a player who keeps attacking', () => {
  for (const classId of CLASS_IDS) {
    const reach = { melee: 190, ranged: 320, summon: 230, mage: 250, katana: 190 }[classId];
    for (let offset = 0; offset < 0.8; offset += 0.2) {
      const visit = arena(classId);
      const { boss, game, player, hits } = visit;
      cast(visit, 'slash', [640, 200], [640, 200 + reach]);
      until(game, () => boss.state === 'chasing');
      boss.brain.decide = () => {};
      let frame = 0;
      hits.length = 0;
      for (; frame < Math.round((1.6 + offset) * 60); frame++) { place(player, boss.x, boss.y + reach); attack(visit, frame); }
      cast(visit, 'surge', [boss.x, boss.y], [boss.x, boss.y + reach]);
      assert.equal(boss.surge.left, surge.marks);
      while (boss.state === 'windup') attack(visit, frame++);
      assert.equal(boss.state, 'staggered', `${classId} ${offset.toFixed(1)}`);
      near(boss.staggerEndsAt - boss.time, surge.stun, 0.05);
      assert.equal(player.captor, null);
    }
  }
});

test('one heavy, class skill, ultimate or parry breaks Collapse at once', () => {
  for (const attackType of CONFIG.combat.blue.strong) {
    const visit = arena();
    const { boss, game, player, state } = visit;
    cast(visit, 'surge');
    run(game, 0.5);
    CombatSystem.resolveHit(player, boss, { attackType, clock: game.clock, world: state });
    assert.equal(boss.surge, null, attackType);
    assert.equal(boss.state, 'staggered', attackType);
  }
});

test('Collapse pulls the player closer but never on top of Zen, and never into a wall', () => {
  const visit = arena();
  const { boss, game, player } = visit;
  const gap = () => Math.hypot(player.x - boss.x, player.y - boss.y);
  cast(visit, 'surge', [640, 200], [640, 560]);
  run(game, 1);
  near(gap(), 360 - surge.pull.speed, 3);
  place(player, 640, 330);
  run(game, 1);
  near(gap(), 130 - 5, 2);
});

test('a used skill keeps its combos away until it has rested', () => {
  const visit = arena();
  const { boss } = visit;
  const holding = ZEN_KITS[3].combos.filter(({ moves }) => moves.includes('swap'));
  holding.forEach((combo) => assert.equal(boss.brain.canUse(combo), true));
  cast(visit, 'swap');
  holding.forEach((combo) => assert.equal(boss.brain.canUse(combo), false));
  boss.time += swap.rest;
  holding.forEach((combo) => assert.equal(boss.brain.canUse(combo), true));
});

test('Zen starts Collapse only near the player, and never uses a skill again before it has rested', () => {
  const { boss: { brain }, state } = arena();
  brain.surgeAt = 0;
  assert.equal(brain.surge(surge.within + 1, state), null);
  assert.deepEqual(brain.surge(surge.within, state).moves, ['surge']);
  const beside = (boss, i) => [Math.min(1200, Math.max(80, boss.x + Math.cos(i) * 190)), Math.min(640, Math.max(80, boss.y + Math.sin(i) * 190))];
  const across = (boss) => [boss.x < 640 ? 1150 : 130, 360];
  const used = new Set();
  for (const [index, stand] of [beside, across, beside, across, beside, across].entries()) {
    const { boss, game, player } = arena(CLASS_IDS[index % 2], 1 + index);
    const last = {};
    const { perform } = boss;
    boss.hp = boss.maxHp * 0.45;
    boss.perform = function (id, ...rest) {
      const { rest: pause } = this.moves[id];
      if (pause) {
        if (id in last) assert.ok(this.time - last[id] >= pause, id);
        last[id] = this.time;
      }
      used.add(id);
      perform.call(this, id, ...rest);
    };
    for (let i = 0; i < 60 * 90; i++) {
      if (i % 200 === 0 && !player.captor) place(player, ...stand(boss, i));
      game.update();
    }
  }
  ['grasp', 'chain', 'rally', 'swap', 'friends', 'surge'].forEach((id) => assert.ok(used.has(id), `never saw ${id}`));
});

test('long fights with random input never trap the player or stop Zen', () => {
  const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
  const actions = ['Mouse0', 'Mouse0', 'Mouse2', 'Space', 'KeyE', 'KeyQ', 'KeyZ'];
  for (const [index, classId] of CLASS_IDS.entries()) {
    const visit = arena(classId, 5 + index);
    const { boss, game, player, state } = visit;
    let held = 0;
    let idle = 0;
    let { clock } = game;
    for (let i = 0; i < 60 * 150; i++) {
      if (i % 17 === 0) {
        game.input.keysDown.clear();
        game.input.mouse.buttons.clear();
        game.input.keysDown.add(keys[Math.floor(Math.random() * keys.length)]);
        aim(visit, boss);
        press(game, actions[Math.floor(Math.random() * actions.length)]);
      }
      boss.hp = Math.max(boss.hp, boss.maxHp * (i < 60 * 40 ? 0.7 : 0.4));
      player.ultimate.charge = 1;
      if (state.characterScreen.active) state.characterScreen.close();
      game.update();
      const passed = game.clock > clock ? 1 : 0;
      ({ clock } = game);
      held = player.captor ? held + passed : 0;
      idle = boss.state === 'chasing' && !boss.awaiting ? idle + passed : 0;
      assert.ok(held < 60 * 3, `${classId} held for ${held}`);
      assert.ok(idle < 60 * 6, `${classId} idle for ${idle}`);
      if (i % 15 === 0) state.render(game.ctx);
    }
    assert.ok(boss.alive && player.alive);
  }
});

test('the marks to break Collapse and Zen\'s level never hide under the HUD or off the screen', () => {
  const visit = arena();
  const { boss, state } = visit;
  const { width, height } = state.map;
  cast(visit, 'surge');
  state.render(visit.game.ctx);
  for (let x = boss.radius; x <= width - boss.radius; x += 26) {
    for (let y = boss.radius; y <= height - boss.radius; y += 26) {
      place(boss, x, y);
      assert.ok(!ClearSpot.covered(SurgeRing.markSpot(boss, state.camera), SurgeRing.markArea(surge), state.camera), `marks at ${x}, ${y}`);
      if (y < height - 180) assert.ok(!ClearSpot.covered(boss.labelSpot(), CONFIG.enemyView.label.area), `level at ${x}, ${y}`);
    }
  }
});

test('a blast that lands a rounding error early still draws', () => {
  const ctx = document.createElement('canvas').getContext('2d');
  assert.throws(() => ctx.arc(0, 0, -1e-12, 0, 1), RangeError);
  for (const drawLanded of [SwapArt.blast, MoonArt.burst, FrostArt.icicle, RootArt.lane]) {
    const hazard = new GroundHazard(null, { x: 0, y: 0, type: 'normal', radius: 120, length: 300, width: 90, delay: 1, drawLanded });
    Object.assign(hazard, { age: 1 - 1e-12, landed: true });
    hazard.render(ctx);
  }
});

test('every skill draws every frame, from the windup to the last spark', () => {
  const casts = [...['grasp', 'chain', 'rally', 'swap', 'surge'].map((id) => [id]), ...friends.calls.map((call) => ['friends', call])];
  casts.forEach(([id, call], index) => {
    for (const still of [true, false]) {
      const visit = arena(CLASS_IDS[index % 2]);
      const { boss, game } = visit;
      cast(visit, 'swap');
      run(game, 2.5);
      if (call) boss.skills.friends.waiting = [call];
      cast(visit, id, [640, 250], [640, 420]);
      for (let frame = 0; frame < 210; frame++) {
        if (still) game.update();
        else attack(visit, frame);
        game.render();
      }
    }
  });
});

test('being thrown into a wall by a blue attack has a stun sound', () => {
  const { game, state, boss, player } = arena();
  const names = [];
  game.audio.play = (name) => names.push(name);
  CombatSystem.resolveHit(boss, player, { attackType: 'blue', clock: game.clock, world: state, multiplier: 0.1, effects: CONFIG.combat.hitEffects.red });
  assert.ok(player.staggeredUntil > game.clock);
  assert.ok(names.includes('redStun'));
  names.forEach((name) => assert.ok(SOUNDS[name] ?? CONFIG.audio.samples[name], name));
});
