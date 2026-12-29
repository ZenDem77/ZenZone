import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from './helpers/headless.mjs';
import { arenaFight, until } from './helpers/moonglass.mjs';
import { awake, frames, order, pashFight, stand } from './helpers/pash.mjs';
import { EXPRESSIONS } from '../data/expressions.js';
import { PASH } from '../data/pash/fight.js';
import { PASH_VOICES } from '../data/pash/sounds.js';

const handsOf = ({ figure, radius }) => figure.hands.map(({ x, y }) => ({ x: x * radius, y: y * radius }));
const apart = (one, other) => one.reduce((sum, hand, index) => sum + Math.hypot(hand.x - other[index].x, hand.y - other[index].y), 0);
const red = (id) => id === 'storm' || (PASH.moves[id].lands ?? PASH.moves[id].type) === 'red';
const beaten = (fight) => {
  fight.boss.hp = 0;
  fight.boss.alive = false;
  frames(fight, 0.05);
};

test('every attack has its own first sign', () => {
  const signs = Object.entries(PASH.moves).map(([id, { windup }]) => {
    const fight = pashFight();
    stand(fight, 180);
    frames(fight, 0.5);
    order(fight, id);
    frames(fight, (windup ?? (id === 'storm' ? PASH.storm.warn : PASH.breath.windup)) * 0.4);
    return { id, hands: handsOf(fight.boss) };
  });
  signs.forEach((one, index) => signs.slice(index + 1).forEach((other) => {
    assert.ok(apart(one.hands, other.hands) >= 18, `${one.id} ${other.id} ${apart(one.hands, other.hands)}`);
  }));
});

test('poses flow without a jump', () => {
  for (const phase of [1, 2]) {
    seedRandom(phase + 3);
    const fight = pashFight();
    const { boss, player } = fight;
    stand(fight, 300);
    boss.phase = phase;
    player.guardUntil = Infinity;
    awake(fight);
    let last = handsOf(boss);
    frames(fight, 30, () => {
      const now = handsOf(boss);
      now.forEach((hand, index) => assert.ok(boss.figure.punching || Math.hypot(hand.x - last[index].x, hand.y - last[index].y) <= 60, boss.moveId));
      last = now;
    });
  }
});

test('he kneels and laughs while stunned and stands up again', () => {
  const fight = pashFight();
  const { boss, state } = fight;
  stand(fight, 200);
  boss.collapse(state);
  frames(fight, 1.5);
  assert.ok(boss.figure.lift > 0.15, `${boss.figure.lift}`);
  assert.equal(boss.expression.id, 'laughing');
  frames(fight, 9);
  assert.ok(Math.abs(boss.figure.lift) < 0.08, `${boss.figure.lift}`);
});

test('his faces fit the moment', () => {
  const fight = pashFight();
  const { boss, player, game, state } = fight;
  stand(fight, 200);
  order(fight, 'surge');
  frames(fight, 0.5);
  assert.equal(boss.expression.id, 'inhaling');
  boss.struck('ultimate', game.clock, state);
  frames(fight, 0.1);
  assert.equal(boss.expression.id, 'coughing');
  assert.ok(player.alive);
  ['inhaling', 'coughing', 'laughing', 'gentle'].forEach((id) => assert.ok(EXPRESSIONS[id], id));
});

test('every move has a windup and an attack sound of its own', () => {
  const used = Object.entries(PASH_VOICES.moves);
  assert.deepEqual(used.map(([id]) => id).sort(), Object.keys(PASH.moves).sort());
  used.forEach(([id, sounds]) => {
    assert.equal(new Set(sounds).size, 2, id);
    used.filter(([other]) => other !== id && red(other) !== red(id)).forEach(([other, theirs]) => assert.ok(!theirs.some((name) => sounds.includes(name)), `${id} ${other}`));
  });
  assert.equal(new Set(used.flatMap(([, sounds]) => sounds)).size, used.length * 2);
});

test('at half HP he bows and drops his robe, and never during a stun', () => {
  const fight = pashFight();
  const { boss, game, state } = fight;
  stand(fight, 300);
  boss.collapse(state);
  frames(fight, 1);
  boss.hp = boss.maxHp * 0.45;
  frames(fight, 6);
  assert.deepEqual([boss.phase, boss.robed], [1, true]);
  assert.ok(until(game, () => boss.phase === 2, 6));
  assert.equal(boss.collapsed, false);
  const start = boss.time;
  frames(fight, 0.6);
  assert.ok(boss.figure.bow > 0.8, `${boss.figure.bow}`);
  assert.equal(boss.robed, true);
  assert.ok(until(game, () => boss.state !== 'busy', 3));
  assert.ok(Math.abs(boss.time - start - PASH.bow.time) < 0.05);
  assert.equal(boss.robed, false);
});

test('Rising Fist comes only in the second phase, and alone', () => {
  const using = PASH.combos.filter(({ moves }) => moves.includes('rising'));
  assert.ok(using.length >= 2 && using.every(({ phase }) => phase === 2));
  let seen = 0;
  for (let seed = 1; seed <= 10; seed++) {
    seedRandom(seed);
    const fight = pashFight();
    const { boss, player, state } = fight;
    stand(fight, seed % 2 ? 300 : 150);
    boss.phase = 2;
    player.guardUntil = Infinity;
    awake(fight);
    frames(fight, 45, () => {
      const dangers = boss.dangers(state);
      const rising = dangers.filter(({ alone }) => alone);
      seen += rising.length;
      rising.forEach((one) => dangers.filter((other) => other !== one).forEach((other) => assert.ok(Math.abs(one.at - other.at) > 0.44, `${seed} ${boss.moveId} ${one.at} ${other.at}`)));
    });
  }
  assert.ok(seen > 0);
});

test('Rising Fist lands where the player stood, 1s after a dark ring', () => {
  const fight = pashFight();
  const { boss, player } = fight;
  stand(fight, 350);
  const spot = { x: player.x, y: player.y };
  order(fight, 'rising');
  frames(fight, PASH.moves.rising.windup + 0.05);
  const [ring] = boss.hazards;
  assert.deepEqual([ring.x, ring.y, ring.type, ring.radius, ring.delay], [spot.x, spot.y, 'red', 105, 1]);
  const { hp } = player;
  frames(fight, 0.9);
  assert.equal(player.hp, hp);
  frames(fight, 0.15);
  assert.ok(player.hp < hp);
});

test('his reflection copies him until the second phase', () => {
  const fight = pashFight();
  const { boss } = fight;
  assert.equal(boss.reflection(), null);
  boss.phase = 2;
  frames(fight, 0.5);
  const other = boss.reflection();
  assert.ok(other.figure !== boss.figure);
  assert.ok(apart(handsOf(boss), handsOf({ figure: other.figure, radius: boss.radius })) > 18);
});

test('beaten, he bows and sinks, and the win counts once', () => {
  const during = { nothing: () => {}, storm: (fight) => { order(fight, 'storm'); frames(fight, 2); }, breath: (fight) => { order(fight, 'surge'); frames(fight, 1); }, stun: (fight) => { fight.boss.collapse(fight.state); frames(fight, 1); } };
  for (const [name, before] of Object.entries(during)) {
    const fight = pashFight();
    const { game, state } = fight;
    stand(fight, 300);
    fight.player.guardUntil = Infinity;
    before(fight);
    const { arena } = game.run;
    const noteWin = arena.noteWin.bind(arena);
    let wins = 0;
    arena.noteWin = (...parameters) => { wins++; return noteWin(...parameters); };
    beaten(fight);
    assert.ok(state.ending, name);
    assert.ok(state.farewell.alive, name);
    assert.equal(state.result, null, name);
    until(game, () => state.result !== null, 1.9);
    assert.equal(state.result, null, name);
    assert.ok(until(game, () => state.result !== null, 1.5), name);
    assert.equal(state.result.won, true, name);
    assert.equal(wins, 1, name);
  }
});

test('leaving during the bow keeps the win', () => {
  const fight = pashFight();
  const { game, state } = fight;
  stand(fight, 300);
  beaten(fight);
  state.leave();
  assert.equal(game.currentStateName, 'Map');
  assert.ok(game.run.arena.record('pash').stars[0]);
});

test('he bows during the intro, and skipping it leaves him standing', () => {
  const { state } = arenaFight({ id: 'pash', level: 75, intro: true });
  const { foe } = state;
  for (let index = 0; index < 55; index++) state.updateCinematic(1 / 60);
  assert.ok(foe.figure.bow > 0.8, `${foe.figure.bow}`);
  state.intro.skip();
  state.updateCinematic(1 / 60);
  assert.equal(state.intro, null);
  assert.equal(foe.figure.bow, 0);
});

test('his fists tear the mist, and it closes again within 2.5s', () => {
  const fight = pashFight();
  const { mist } = fight.state.map.visuals;
  const torn = () => mist.puffs.reduce((sum, puff) => sum + puff.torn, 0);
  stand(fight, 500);
  assert.equal(torn(), 0);
  order(fight, 'mountain');
  frames(fight, 1.9);
  assert.ok(torn() > 0.3, `${torn()}`);
  fight.state.projectiles = [];
  for (let index = 0; index < 150; index++) fight.state.updateRealtime(1 / 60);
  assert.ok(torn() < 0.01);
  assert.equal(arenaFight({ id: 'matt' }).state.map.visuals.mist, null);
});
