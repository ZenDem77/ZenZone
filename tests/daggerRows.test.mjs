import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMAIN_CUTS } from '../data/dagger/domain.js';
import { lakeVisit, wake } from './helpers/kiyo.mjs';
import { run } from './helpers/headless.mjs';
import { STEPS, arena, foe, grows, hold, lost, near, openDomain, pressE, pressQ, release, sceneEnds, send, tap, wait } from './helpers/dagger.mjs';

const TICK = 1 / 60;
const BONUS = 1.2;
const CUT = 0.6;
const SHADOW = 0.15 * CUT;
const same = (value, wanted, name = '', slack = 1e-3) => assert.ok(near(value, wanted, slack), `${name}: ${value} is not ${wanted}`);

const inside = ({ at = 200, open = true, ...options } = {}) => {
  const setup = arena(STEPS.umbra, options);
  const enemy = foe(setup, at);
  wait(setup, TICK);
  if (open) openDomain(setup);
  return { ...setup, enemy };
};
const finished = ({ player }) => player.cuts.row.finished;
const share = (rows) => rows.reduce((sum, { cuts = 3, finisher }) => sum + cuts * (CUT + SHADOW) + finisher, 0) * BONUS;

test('each press is one cut for 0.6 every 0.24s, only on the target', () => {
  const setup = inside();
  const { enemy } = setup;
  const behind = foe(setup, 260);
  const near60 = foe(setup, 60, 60);
  wait(setup, TICK);
  assert.ok(near60.held && behind.held);
  setup.player.lock.take(enemy);
  same(grows(setup, enemy, () => tap(setup)), CUT * BONUS, 'the cut');
  same(grows(setup, enemy, () => wait(setup, 0.2)), SHADOW * BONUS, 'its shadow');
  same(lost(setup, behind) + lost(setup, near60), 0, 'the others');
  wait(setup, 0.3);
  const start = setup.game.clock;
  const times = [];
  for (const key of 'LEL') {
    if (key === 'E') pressE(setup);
    else tap(setup);
  }
  let before = lost(setup, enemy);
  while (setup.game.clock < start + 0.7) {
    wait(setup, TICK);
    const now = lost(setup, enemy);
    if (now - before > 0.5) times.push(setup.game.clock);
    before = now;
  }
  assert.equal(times.length, 2, 'the first came at once, two wait');
  same(times[1] - times[0], DOMAIN_CUTS.every, 'the time between', TICK + 1e-3);
});

test('holding attack or E does not cut by itself', () => {
  const setup = inside();
  hold(setup);
  setup.game.input.keysDown.add('KeyE');
  wait(setup, 1);
  same(lost(setup, setup.enemy), 0, 'nothing');
  setup.game.input.keysDown.clear();
  release(setup);
});

test('the three rows deal 1.6, 1 and 1.2, and Execution 2.4 below 30% HP', () => {
  for (const [keys, finisher, hp] of [['LLLE', 1.6, 1], ['LELE', 1, 1], ['EELL', 1.2, 1], ['EELL', 2.4, 0.29], ['EELL', 1.2, 0.31], ['LLLE', 1.6, 0.29]]) {
    const setup = inside();
    const { enemy } = setup;
    enemy.hp = enemy.maxHp * hp;
    same(grows(setup, enemy, () => { send(setup, keys); wait(setup, 0.1); }), share([{ finisher }]), `${keys} at ${hp}`);
    assert.equal(finished(setup), 1, keys);
  }
});

test('Thousand Cuts is many small hits, and the next press works after 0.2s', () => {
  const setup = inside();
  const { enemy, game } = setup;
  send(setup, 'LLL');
  let hits = 0;
  let before = lost(setup, enemy);
  const { cuts } = setup.player;
  const due = cuts.nextAt;
  pressE(setup);
  const start = game.clock;
  while (game.clock < start + 0.22) {
    wait(setup, TICK);
    const now = lost(setup, enemy);
    if (now > before + 1e-6) hits++;
    before = now;
  }
  assert.ok(hits >= 6, `${hits} hits`);
  same(cuts.nextAt - due, 0.2, 'the finisher', TICK + 1e-3);
  same(grows(setup, enemy, () => tap(setup)), CUT * BONUS, 'the next cut');
});

test('Gallows makes the domain 0.6s longer, once', () => {
  const setup = inside();
  const { player, game } = setup;
  const ends = player.domain.until;
  send(setup, 'LELE');
  same(player.domain.until, ends + 0.6, 'first');
  send(setup, 'LELE');
  same(player.domain.until, ends + 0.6, 'second');
  assert.equal(finished(setup), 2);
  wait(setup, player.domain.left(game.clock) + 0.05);
  assert.ok(!player.domain);
  Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
  pressQ(setup);
  const again = player.domain.until;
  send(setup, 'LELE');
  same(player.domain.until, again + 0.6, 'and again in the next domain');
});

test('the first finished row fills the bar, each further one gives a link', () => {
  const setup = inside();
  const { player } = setup;
  assert.equal(player.current.share, 0);
  send(setup, 'LL');
  same(player.current.share, 0.14, 'two cuts');
  send(setup, 'LE');
  assert.ok(player.current.full, 'the first row fills it');
  player.current.set(0);
  send(setup, 'LELE');
  same(player.current.share, 1 / 3 + 0.21, 'the second row');
  player.current.set(0);
  send(setup, 'EELL');
  same(player.current.share, 1 / 3 + 0.21, 'the third row');
});

test('a wrong order costs nothing and starts a new row', () => {
  const setup = inside();
  const { enemy, player } = setup;
  same(grows(setup, enemy, () => { send(setup, 'LEEL'); wait(setup, 0.1); }), 4 * (CUT + SHADOW) * BONUS, 'four cuts');
  assert.equal(finished(setup), 0);
  assert.equal(player.sign.word, null);
  assert.ok(!player.isStaggered(setup.game.clock));
  same(player.current.share, 0.28, 'four cuts of current');
});

test('extra clicks before a row do not spoil it, the marks always show how far it is', () => {
  const setup = inside();
  const { player } = setup;
  send(setup, 'LLLLL');
  assert.equal(player.cuts.row.marks, 'LLL');
  send(setup, 'E');
  assert.equal(finished(setup), 1);
  assert.equal(player.cuts.row.marks, '');
  send(setup, 'LLELE');
  assert.equal(finished(setup), 2);
  send(setup, 'LE');
  assert.equal(player.cuts.row.marks, 'LE');
  send(setup, 'E');
  assert.equal(player.cuts.row.marks, 'EE');
  send(setup, 'LL');
  assert.equal(finished(setup), 3);
});

test('a row typed faster than the cuts is not lost', () => {
  const setup = inside();
  send(setup, 'LLLE', 0.08);
  wait(setup, 0.8);
  assert.equal(finished(setup), 1);
  same(lost(setup, setup.enemy), share([{ finisher: 1.6 }]), 'all of it');
});

test('two buttons in the same tick are two cuts in that order', () => {
  const both = (setup, first, second) => {
    for (const key of [first, second]) setup.game.input.pressed.push({ code: key === 'L' ? 'Mouse0' : 'KeyE', time: setup.game.clock });
    wait(setup, 0.5);
  };
  const one = inside();
  send(one, 'LL');
  both(one, 'L', 'E');
  assert.equal(finished(one), 1, 'L then E ends Thousand Cuts');
  const other = inside();
  send(other, 'E');
  both(other, 'E', 'L');
  assert.equal(other.player.cuts.row.marks, 'EEL', 'E then L');
  send(other, 'L');
  assert.equal(finished(other), 1);
});

test('Last Link deals 6, 8, 10, 12 and 15 after 0 to 4 rows, and others get 5', () => {
  for (const [rows, multiplier] of [[0, 6], [1, 8], [2, 10], [3, 12], [4, 15], [5, 15]]) {
    const setup = inside();
    const { enemy, player } = setup;
    const other = foe(setup, -150, 60);
    wait(setup, TICK);
    player.lock.take(enemy);
    for (let index = 0; index < rows; index++) send(setup, 'LELE');
    wait(setup, 1.1);
    player.current.set(1);
    same(grows(setup, other, () => same(grows(setup, enemy, () => pressQ(setup)), multiplier * BONUS, `${rows} rows`)), 5 * BONUS, 'the other one');
  }
});

test('it needs all three links and an open domain, not in the first second', () => {
  const setup = inside({ open: false });
  const { player, enemy } = setup;
  player.current.set(1);
  pressQ(setup);
  assert.ok(!player.domain, 'without a charge nothing happens');
  openDomain(setup);
  wait(setup, 0.1);
  pressQ(setup);
  wait(setup, 0.3);
  assert.ok(player.domain && player.current.full, 'Q twice wastes nothing');
  same(lost(setup, enemy), 0, 'no damage');
  wait(setup, 0.7);
  player.current.set(0.9);
  pressQ(setup);
  wait(setup, 0.1);
  assert.ok(player.domain, 'two links are not enough');
  same(player.current.share, 0.9);
  wait(setup, 0.5);
  player.current.set(1);
  pressQ(setup);
  assert.ok(!player.domain);
  same(lost(setup, enemy), 6 * BONUS);
});

test('it closes the domain, stuns survivors 1s and counts as one ultimate', () => {
  const setup = inside({ current: 1 });
  const { player, enemy, game } = setup;
  wait(setup, 1.1);
  pressQ(setup);
  assert.ok(!player.domain && player.captor === null);
  assert.ok(!enemy.held);
  assert.equal(enemy.state, 'staggered');
  same(enemy.staggerEndsAt - enemy.time, 1, 'the stun', 0.05);
  assert.equal(player.counters.ultimates, 1);
  assert.equal(player.current.share, 0);
  same(player.ultimate.cooldownRemaining(game.clock), 30, 'the cooldown', 0.05);
  assert.equal(player.ultimate.charge, 0, 'it does not charge the next one');
});

test('a press while a finisher runs is remembered', () => {
  const setup = inside();
  const { player, enemy } = setup;
  wait(setup, 0.6);
  send(setup, 'LLL');
  pressE(setup);
  wait(setup, TICK);
  pressQ(setup);
  assert.ok(player.domain, 'the finisher goes on');
  wait(setup, 0.3);
  sceneEnds(setup);
  assert.ok(!player.domain, 'then it comes');
  same(lost(setup, enemy), share([{ finisher: 1.6 }]) + 8 * BONUS, 'all of it', 0.02);
});

test('Q goes before clicks that wait, and still works in the last moment', () => {
  const busy = inside({ current: 1 });
  wait(busy, 1.1);
  send(busy, 'LLLL', TICK);
  assert.ok(busy.player.cuts.waiting.length >= 2);
  pressQ(busy);
  wait(busy, 0.25);
  sceneEnds(busy);
  assert.ok(!busy.player.domain, 'right after the running cut');
  same(lost(busy, busy.enemy), (CUT + SHADOW + 6) * BONUS, 'one cut and Last Link');
  const late = inside({ current: 1 });
  wait(late, late.player.domain.left(late.game.clock) - 0.1);
  tap(late);
  pressQ(late);
  assert.ok(late.player.domain, 'a cut is running');
  wait(late, 0.2);
  sceneEnds(late);
  assert.ok(!late.player.domain);
  same(lost(late, late.enemy), (CUT + 6) * BONUS, 'it is not lost', 0.2);
});

test('pointing at another enemy changes the target, and the nearest one is next when it dies', () => {
  const setup = inside();
  const { player, enemy, game, state } = setup;
  const point = (at) => Object.assign(game.input.mouse, state.camera.worldToScreen(at));
  const other = foe(setup, -150, 80);
  const far = foe(setup, 0, 330);
  wait(setup, 0.4);
  assert.ok(player.lock.target === enemy);
  point(other);
  wait(setup, 0.3);
  assert.ok(player.lock.target === other);
  same(grows(setup, other, () => tap(setup)), CUT * BONUS, 'the new one');
  same(lost(setup, enemy), 0);
  point({ x: player.x, y: player.y - 250 });
  other.alive = false;
  wait(setup, TICK * 2);
  assert.ok(player.lock.target === enemy, 'the nearest one');
  assert.ok(far.held);
});

test('a finished combo is announced by name and count', () => {
  const setup = inside();
  const { sign } = setup.player;
  send(setup, 'LLL');
  assert.equal(sign.word, null);
  assert.deepEqual(sign.marks.map(({ kind }) => kind), ['L', 'L', 'L']);
  send(setup, 'E');
  assert.equal(sign.word.text, 'Thousand Cuts!');
  assert.equal(sign.word.count, 1);
  send(setup, 'LELE');
  assert.equal(sign.word.text, 'Gallows!');
  assert.equal(sign.word.count, 2);
  send(setup, 'EELL');
  assert.equal(sign.word.text, 'Execution!');
  assert.equal(sign.word.count, 3);
});

test('against Kiyo every cut and Last Link hit the head', () => {
  const visit = lakeVisit({ classId: 'dagger', path: STEPS.umbra });
  const { game, state, player } = visit;
  wake(visit);
  const { head } = state.lair;
  for (let left = 600; head.intangible && left > 0; left--) run(game, TICK);
  head.brain.restUntil = Infinity;
  head.level = player.level;
  Object.assign(player, { x: head.x + 200, y: head.y });
  run(game, TICK);
  openDomain(visit);
  assert.ok(head.held);
  head.body.parts = [{ x: player.x + 60, y: player.y, radius: 40 }];
  const at = () => lost(visit, head);
  const start = at();
  tap(visit);
  same((at() - start) / ((1 + head.vulnerableBonus) * BONUS), CUT, 'the cut', 0.02);
  run(game, 1.1);
  player.current.set(1);
  const before = at();
  pressQ(visit);
  same((at() - before) / ((1 + head.vulnerableBonus) * BONUS), 6, 'Last Link', 0.1);
});

test('a held attack goes on charging when the domain opens or closes', () => {
  const setup = inside({ open: false, current: 1 });
  const { player, enemy, game } = setup;
  hold(setup);
  wait(setup, 0.45);
  assert.ok(player.heavy.charging);
  openDomain(setup);
  assert.ok(player.heavy.charging, 'still charging');
  wait(setup, 0.35);
  same(grows(setup, enemy, () => { release(setup); wait(setup, 0.45); }), 3.4 * BONUS, 'Black Bolt inside');
  player.current.set(1);
  wait(setup, player.domain.left(game.clock) - 0.4);
  hold(setup);
  wait(setup, 0.45);
  assert.ok(!player.domain && player.heavy.charging);
  wait(setup, 0.6);
  same(grows(setup, enemy, () => { release(setup); wait(setup, 0.55); }), 3.4, 'Black Bolt outside');
});

test('no press from inside goes off outside, and none from outside goes off inside', () => {
  const setup = inside({ shadows: false });
  const { player, enemy, game } = setup;
  Object.assign(enemy, { x: player.x + 90 });
  wait(setup, player.domain.left(game.clock) - 0.16);
  send(setup, 'LLL', TICK);
  assert.ok(player.domain && player.cuts.waiting.length > 0, 'two cuts still wait');
  hold(setup);
  wait(setup, 0.1);
  assert.ok(!player.domain);
  const before = lost(setup, enemy);
  release(setup);
  wait(setup, 0.6);
  same(lost(setup, enemy), before, 'nothing after closing');
  tap(setup);
  wait(setup, 0.2);
  assert.ok(lost(setup, enemy) > before, 'a new click works');
  const other = inside({ open: false, shadows: false });
  Object.assign(other.enemy, { x: other.player.x + 90 });
  tap(other);
  tap(other);
  openDomain(other);
  const start = lost(other, other.enemy);
  wait(other, 0.6);
  same(lost(other, other.enemy), start, 'an old click makes no cut');
});

test('finished rows and Gallows survive saving', async () => {
  const { SnapshotSystem } = await import('../systems/SnapshotSystem.js');
  const setup = inside();
  const { enemy } = setup;
  send(setup, 'LELELLLE');
  const data = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(setup.player, setup.game.clock)));
  const later = arena(STEPS.umbra);
  const found = foe(later, 0);
  Object.assign(found, { x: enemy.x, y: enemy.y });
  SnapshotSystem.restorePlayer(later.player, data, later.game.clock);
  wait(later, TICK);
  assert.equal(finished(later), 2);
  const { until } = later.player.domain;
  send(later, 'LELE');
  same(later.player.domain.until, until, 'Gallows was used already');
  same(later.player.current.share, 1);
});

test('the best order fits into one domain', () => {
  const setup = inside({ current: 1, minors: 4 });
  const { player, enemy, game } = setup;
  const opened = game.clock;
  hold(setup);
  wait(setup, 0.75);
  release(setup);
  wait(setup, 0.34);
  send(setup, 'LLLELELE');
  enemy.hp = enemy.maxHp * 0.2;
  const before = lost(setup, enemy);
  const first = 4 * BONUS + share([{ finisher: 1.6 }, { finisher: 1 }]);
  send(setup, 'EELLEELL');
  pressQ(setup);
  wait(setup, 0.05);
  sceneEnds(setup);
  assert.ok(!player.domain);
  const time = game.clock - opened;
  const total = first + lost(setup, enemy) - before;
  assert.ok(time < 6.6, `${time}s`);
  assert.ok(Math.abs(total - 42) <= 2.5, `${total} normal hits in ${time}s`);
  const plain = inside();
  while (plain.player.domain?.left(plain.game.clock) > 0.35) send(plain, 'L');
  pressQ(plain);
  wait(plain, 0.05);
  sceneEnds(plain);
  assert.ok(!plain.player.domain);
  const clicked = lost(plain, plain.enemy);
  assert.ok(Math.abs(clicked - 26) <= 2.5, `${clicked} normal hits with clicks`);
});

test('a perfect Backstab and Reel In are named, plain ones are not', () => {
  for (const [kind, word] of [['backstab', 'Backstab!'], ['reel', 'Reel In!']]) {
    for (const perfect of [true, false]) {
      const setup = arena(STEPS.assassin);
      const enemy = foe(setup, 120);
      wait(setup, TICK);
      setup.player.string.arm(kind, { perfect, target: enemy }, setup.game.clock);
      tap(setup);
      wait(setup, 0.35);
      assert.equal(setup.player.sign.word, null, 'the first click says nothing');
      tap(setup);
      wait(setup, 0.3);
      assert.equal(setup.player.sign.word?.text ?? null, perfect ? word : null, `${kind} ${perfect}`);
    }
  }
});

test('a press from inside that turns into a heavy attack outside does not eat the next click', () => {
  const setup = inside({ current: 1 });
  const { player, enemy, game } = setup;
  wait(setup, player.domain.left(game.clock) - 0.05);
  hold(setup);
  wait(setup, 0.6);
  assert.ok(!player.domain && player.heavy.charging);
  release(setup);
  wait(setup, 1.5);
  assert.ok(grows(setup, enemy, () => { tap(setup); wait(setup, 0.3); }) > 0.3, 'the click works');
});

test('a row typed right after a heavy inside counts from its first press', () => {
  for (const [name, current, charge] of [['Spark', 0.4, 0.4], ['Surge', 0.7, 0.9], ['Black Bolt', 1, 1.7]]) {
    for (const pace of [0.24, 0.1]) {
      for (const keys of ['LLLE', 'LELE', 'EELL']) {
        const setup = inside({ current });
        setup.player.current.set(current);
        hold(setup);
        wait(setup, charge);
        release(setup);
        assert.ok(setup.player.rush, `${name} is on its way`);
        send(setup, keys, pace);
        wait(setup, 1.4);
        assert.equal(finished(setup), 1, `${keys} every ${pace}s after ${name}`);
        assert.equal(setup.player.cuts.waiting.length, 0);
      }
    }
  }
});

test('many presses during a heavy inside do not pile up', () => {
  const setup = inside();
  setup.player.current.set(1);
  hold(setup);
  wait(setup, 1.7);
  release(setup);
  send(setup, 'LLLLLLLLLL', 1 / 30);
  assert.ok(setup.player.cuts.waiting.length <= DOMAIN_CUTS.queue + 1, `${setup.player.cuts.waiting.length}`);
});

test('Q without full links inside says how many are full, and never talks about the charge', () => {
  const setup = inside();
  const { player, state, game } = setup;
  const said = (simple = false) => state.ultimateHint.active ? state.ultimateHint.lines(player.ultimate, game.clock, simple) : [];
  player.current.set(0.4);
  wait(setup, 1.1);
  pressQ(setup);
  assert.deepEqual(said(), ['Full links: 1 of 3']);
  assert.deepEqual(said(true), ['Fill your links: 1 of 3']);
  assert.ok(player.domain, 'it stays open');
  const early = inside();
  early.player.current.set(1);
  pressQ(early);
  assert.equal(early.state.ultimateHint.active, false, 'in the first second nothing is missing');
  const waiting = inside();
  wait(waiting, 1.1);
  for (const key of 'LLLE') waiting.player.cuts.add(key);
  pressQ(waiting);
  assert.equal(waiting.state.ultimateHint.active, false, 'the finisher on its way will fill the bar');
});
