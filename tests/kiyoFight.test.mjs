import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { lakeVisit, placeFromShore, stepIn, wake } from './helpers/kiyo.mjs';
import { DEATH } from './helpers/reaper.mjs';
import { KIYO, POISON } from '../data/kiyo/fight.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { KIYO_VOICES } from '../data/kiyo/sounds.js';
import { ENEMY_STAT_TARGETS } from '../data/enemies.js';
import { KiyoSigns } from '../render/kiyo/KiyoSigns.js';

const CLASS_IDS = ['melee', 'ranged', 'summon', 'mage', 'katana', 'scythe'];

const fight = (options = {}) => {
  const visit = wake(lakeVisit(options));
  visit.head = visit.state.lair.head;
  visit.state.spawner.update = () => {};
  return visit;
};

const quiet = (visit) => {
  visit.head.brain.update = () => {};
  run(visit.game, 0.2);
  return visit;
};

const sturdy = ({ player }) => {
  player.guardUntil = -Infinity;
  player.invincibleUntil = -Infinity;
  player.hp = player.maxHp;
};

const perform = (visit, id, seconds) => {
  const { head, state, game } = visit;
  sturdy(visit);
  head.doubled = false;
  head.perform(id, 0, state);
  head.doubled = false;
  if (seconds) run(game, seconds);
};

const dodge = (visit, seconds) => {
  for (let i = 0; i < seconds * 60; i++) {
    visit.player.guardUntil = Infinity;
    run(visit.game, 1 / 60);
  }
};

test('Kiyo is level 85 whatever the player is', () => {
  for (const level of [50, 100]) assert.equal(fight({ level }).head.level, 85);
  assert.equal(ENEMY_STAT_TARGETS.kiyo.enemyHitsToKill, 6);
  assert.equal(KIYO_LAKE.rest, 180);
});

test('more than 150 px from the water for 1.5s makes Kiyo withdraw, and she wakes again with full HP and no rest', () => {
  const visit = quiet(fight());
  visit.head.hp /= 2;
  visit.player.poison.add(visit.game.clock);
  placeFromShore(visit, 160);
  run(visit.game, 1.4);
  assert.ok(visit.state.boss);
  assert.equal(visit.state.lair.stage, 'awake');
  run(visit.game, 0.2);
  assert.equal(visit.state.lair.stage, 'leaving');
  assert.ok(visit.state.boss);
  assert.equal(visit.player.poison.doses, 1);
  run(visit.game, 5);
  assert.ok(visit.state.boss === null);
  assert.equal(visit.game.run.kiyo.rest, 0);
  assert.equal(visit.state.enemies.length, 0);
  stepIn(visit, 2.1);
  assert.equal(visit.state.boss.hp, visit.state.boss.maxHp);
});

test('the head never goes more than 150 px onto land, and the player is never pushed out', () => {
  const visit = fight();
  const { state, player, lake, game } = visit;
  let angle = Math.PI;
  for (let i = 0; i < 60 * 60; i++) {
    angle += 0.0022;
    player.hp = player.maxHp;
    if (!player.captor) placeFromShore(visit, 140, angle);
    run(game, 1 / 60);
    if (i === 1500) state.boss.hp = state.boss.maxHp * 0.4;
    assert.ok(lake.contains(state.boss, KIYO_LAKE.shore + 1), `${i}: ${state.boss.moveId} ${state.boss.state}`);
    assert.ok(Number.isFinite(state.boss.x + state.boss.y));
  }
});

test('Kiyo never touches anyone else', () => {
  const visit = fight();
  const { state, lake, game, player } = visit;
  const others = ['elite', 'elite', 'legend'].map((tier, index) => state.spawner.createEnemy(tier, { x: lake.x + index * 90 - 90, y: lake.y }, 80));
  others.forEach((enemy) => { enemy.update = () => {}; });
  state.enemies.push(...others);
  for (let i = 0; i < 40 * 60; i++) {
    player.hp = player.maxHp;
    run(game, 1 / 60);
  }
  others.forEach((enemy, index) => {
    assert.equal(enemy.hp, enemy.maxHp);
    assert.equal(enemy.x, lake.x + index * 90 - 90);
  });
});

test('nothing respawns within 900 px of the lake during the fight', () => {
  const { state, lake, player } = wake(lakeVisit());
  const { spawner } = state;
  spawner.freshPosition = () => ({ x: lake.x + lake.maxRadius + 500, y: lake.y });
  assert.equal(spawner.respawnPosition({}, player, state.enemies), null);
  assert.ok(spawner.respawnPosition({}, player, []));
});

test('a save during the fight keeps Kiyo out and puts the player on dry ground', () => {
  const { state, lake } = wake(lakeVisit());
  const snapshot = state.snapshot();
  assert.equal(snapshot.map.enemies.length, 0);
  assert.ok(!lake.contains(snapshot.player));
});

const share = (phase) => {
  const combos = KIYO.combos.filter(({ phase: from = 1 }) => from <= phase);
  const count = (keep) => combos.reduce((sum, { weight, moves }) => sum + weight * moves.filter(keep).length, 0);
  return count((id) => KIYO.moves[id].type === 'normal') / count(() => true);
};

test('about one attack in seven is normal in both phases', () => {
  for (const phase of [1, 2]) assert.ok(share(phase) >= 0.1 && share(phase) <= 0.2, `${phase}: ${share(phase)}`);
});

test('red, gold and blue hits add one dose, dodged ones none, normal ones none', () => {
  for (const id of ['strike', 'below', 'tailSweep', 'coil', 'dragUnder', 'surge', 'flick', 'snap']) {
    const visit = quiet(fight());
    const { player, head, game } = visit;
    perform(visit, id, 0);
    for (let i = 0; i < 300 && head.hitsLanded === 0; i++) run(game, 1 / 60);
    assert.equal(head.hitsLanded, 1, id);
    assert.equal(player.poison.doses, KIYO.moves[id].type === 'normal' ? 0 : 1, id);
    if (id === 'surge') continue;
    const dodged = quiet(fight());
    dodged.player.guardUntil = Infinity;
    dodged.head.perform(id, 0, dodged.state);
    dodge(dodged, 4);
    assert.equal(dodged.player.poison.doses, 0, `${id} dodged`);
  }
});

test('False Strike, Double Coil and Venom Breath wait for phase 2', () => {
  assert.ok(KIYO.combos.filter(({ phase = 1 }) => phase === 1).every(({ moves }) => !moves.includes('falseStrike')));
  const { head, state } = quiet(fight());
  for (let i = 0; i < 30; i++) {
    head.perform('coil', 0, state);
    assert.equal(head.doubled, false);
    head.perform('surge', 0, state);
    assert.equal(head.surgeKind, 'tighten');
  }
});

test('False Strike darts, stops short, and only then lunges', () => {
  const visit = quiet(fight());
  const { head, player, game } = visit;
  placeFromShore(visit, -320);
  run(game, 0.1);
  Object.assign(head, { x: player.x + 300, y: player.y });
  perform(visit, 'falseStrike', 0.84);
  assert.ok(head.x < player.x + 235 && head.x > player.x + 190, `${head.x - player.x}`);
  assert.equal(head.hitsLanded, 0);
  run(game, 0.6);
  assert.equal(head.hitsLanded, 1);
});

test('From Below follows onto the shore strip and never farther', () => {
  const visit = quiet(fight());
  const { head, state, game, lake } = visit;
  placeFromShore(visit, 145);
  head.perform('below', 0, state);
  for (let i = 0; i < 240; i++) {
    run(game, 1 / 60);
    if (head.diving) assert.ok(head.isInvincible(game.clock));
    assert.ok(lake.contains(head, KIYO_LAKE.shore + 1));
  }
  assert.ok(head.hitsLanded > 0);
});

test('every move has its own first sign and two sounds', () => {
  const ids = Object.keys(KIYO.moves);
  assert.deepEqual(Object.keys(KIYO_VOICES.moves).sort(), [...ids].sort());
  assert.equal(new Set(ids.map((id) => KIYO_VOICES.moves[id][0])).size, ids.length);
  ids.forEach((id) => assert.equal(typeof KiyoSigns[id], 'function', id));
});

test('Coil holds for the gold stun, deals one gold hit in all and one dose, then half a second is safe', () => {
  const visit = quiet(fight());
  const { head, player, game, state } = visit;
  const lost = [];
  state.damageNumbers.spawn = ({ target, amount }) => { if (target === player) lost.push(amount); };
  perform(visit, 'coil', 1.2);
  assert.equal(player.captor, head.grip);
  const [first] = lost;
  run(game, 1.45);
  assert.equal(player.captor, null);
  assert.equal(lost.length, 4);
  assert.ok(Math.abs(lost.reduce((sum, amount) => sum + amount, 0) / (first / KIYO.hold.first) - 1) < 0.02);
  assert.equal(player.poison.doses, 1);
  assert.ok(player.isInvincible(game.clock + 0.3));
});

test('Drag Under ends in the middle of the lake', () => {
  const visit = quiet(fight());
  const { player, game, lake, head } = visit;
  perform(visit, 'dragUnder', 0);
  for (let i = 0; i < 90 && !player.captor; i++) run(game, 1 / 60);
  assert.equal(head.grip.dragTo.x, lake.x);
  for (let i = 0; i < 120 && player.captor; i++) run(game, 1 / 60);
  assert.ok(Math.hypot(player.x - lake.x, player.y - lake.y) < 60);
});

test('every class can answer Coil, and Double Coil asks twice', () => {
  for (const classId of CLASS_IDS) {
    const visit = quiet(fight({ classId }));
    const { head, player, game, state } = visit;
    let asked = 0;
    player.tryDefend = () => { asked++; return true; };
    sturdy(visit);
    head.perform('coil', 0, state);
    head.doubled = true;
    run(game, 1.15);
    assert.equal(asked, 1, classId);
    assert.equal(head.moveId, 'coilSecond', classId);
    run(game, 0.65);
    assert.equal(asked, 2, classId);
    assert.equal(player.captor, null, classId);
  }
});

test('being caught by the first ring cancels the second', () => {
  const visit = quiet(fight());
  const { head, state, game } = visit;
  sturdy(visit);
  head.perform('coil', 0, state);
  head.doubled = true;
  run(game, 3);
  assert.equal(head.moveId, 'coil');
  assert.equal(head.hitsLanded, 1);
});

test('death, travel, a break and sleep all let the player go', () => {
  const ways = {
    travel: ({ state }) => state.resetCombat(),
    break: ({ head, state }) => head.collapse(state),
    sleep: ({ state }) => state.lair.sink(state),
    death: ({ player, game }) => { player.hp = 0; run(game, 1 / 60); },
  };
  for (const [way, end] of Object.entries(ways)) {
    const visit = quiet(fight());
    perform(visit, 'coil', 1.3);
    assert.ok(visit.player.captor, way);
    end(visit);
    assert.equal(visit.player.captor, null, way);
  }
});

test('a blue attack hits in the lake and on 150 px of shore, and not beyond', () => {
  for (const [distance, hits] of [[-150, 1], [140, 1], [175, 0]]) {
    const visit = quiet(fight());
    placeFromShore(visit, distance);
    visit.head.time += 0;
    visit.state.lair.guard = () => {};
    perform(visit, 'surge', 2.6);
    assert.equal(visit.head.hitsLanded, hits, `${distance}`);
  }
});

test('the head comes within reach of a melee player during a blue attack, wherever they stand', () => {
  for (let spot = 0; spot < 24; spot++) {
    const visit = quiet(fight());
    const { head, player, game } = visit;
    placeFromShore(visit, spot % 2 ? 140 : -200, (spot / 24) * Math.PI * 2);
    Object.assign(head, head.restSpot(player));
    perform(visit, 'surge', 0.7);
    const gap = Math.hypot(head.x - player.x, head.y - player.y) - head.radius;
    assert.ok(gap <= player.reach, `${spot}: ${gap} > ${player.reach}`);
    assert.ok(game.clock > 0);
  }
});

test('hits on the head put out a blue attack, an unbroken one adds a dose and takes all dashes', () => {
  const broken = quiet(fight());
  perform(broken, 'surge', 0.5);
  broken.head.struck('normal', broken.game.clock, broken.state);
  broken.head.struck('normal', broken.game.clock, broken.state);
  assert.equal(broken.head.state, 'staggered');
  const taken = quiet(fight());
  perform(taken, 'surge', 0);
  for (let i = 0; i < 180 && taken.head.hitsLanded === 0; i++) run(taken.game, 1 / 60);
  assert.equal(taken.player.poison.doses, 1);
  assert.equal(taken.player.dashCharges, 0);
});

test('a full break bar drops the head on dry shore for 4s and 30% more damage', () => {
  for (const distance of [-150, 44]) {
    const visit = quiet(fight());
    const { head, state, game, lake } = visit;
    placeFromShore(visit, distance);
    run(game, 0.5);
    head.collapse(state);
    run(game, 0.8);
    assert.ok(!lake.contains(head) && lake.contains(head, 151), `${distance}`);
    assert.ok(Math.abs(head.vulnerableBonus - 0.3) < 1e-9);
    run(game, 2.8);
    assert.ok(head.collapsed);
    run(game, 0.8);
    assert.ok(!head.collapsed);
  }
});

test('at half HP the water darkens and the new attacks join', () => {
  const visit = fight();
  const { head, state, player } = visit;
  const seen = new Set();
  const performed = head.perform.bind(head);
  head.perform = (id, ...rest) => {
    performed(id, ...rest);
    seen.add(id);
    if (head.doubled) seen.add('double');
    if (id === 'surge') seen.add(head.surgeKind);
  };
  head.hp = head.maxHp * 0.49;
  for (let i = 0; i < 100 * 60; i++) {
    player.hp = player.maxHp;
    run(visit.game, 1 / 60);
  }
  assert.equal(head.phase, 2);
  assert.ok(state.lair.darkens);
  ['falseStrike', 'double', 'tighten', 'breath'].forEach((id) => assert.ok(seen.has(id), id));
  assert.ok(KIYO_LAKE.dark.opacity <= 0.45);
  assert.equal(POISON.most, 3);
});

test('Kiyo cannot be killed', () => {
  const visit = quiet(fight());
  const { head, state } = visit;
  assert.equal(head.leastHp, 1);
  assert.equal(state.boss, head);
});

test('waking Kiyo again counts as a new boss fight for the Reaper', () => {
  const visit = fight({ classId: 'scythe', path: DEATH });
  const { state, player, game } = visit;
  const first = state.lair.head;
  player.notDoneYet.spent = true;
  Object.assign(player.ultimate, { uses: 1, until: Infinity });
  state.lair.clear(state);
  placeFromShore(visit, 300);
  run(game, 0.1);
  wake(visit);
  assert.ok(state.lair.head !== null && state.lair.head !== first);
  assert.equal(player.notDoneYet.spent, false);
  assert.equal(player.ultimate.showsFull(game.clock, state), true);
  assert.equal(player.ultimate.until, Infinity, 'a running Agony Divine goes on');
});
