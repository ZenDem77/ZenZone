import test from 'node:test';
import assert from 'node:assert/strict';
import { BLADEMASTER, DUELIST, KENSEI, aim, arena, flicker, foe, guard, hold, lost, release, strike, tap, wait } from './helpers/ronin.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { run } from './helpers/headless.mjs';
import { KATANA_ATTACK } from '../data/katana/combat.js';
import { KATANA_SENSES } from '../data/katana/senses.js';
import { ClassTab } from '../ui/character/ClassTab.js';

const { lead } = KATANA_SENSES.zanshin;
const TICK = 1 / 60;
const near = (actual, expected, slack, message = '') => assert.ok(Math.abs(actual - expected) <= slack, `${message} ${actual} != ${expected}`);
const glints = ({ state }) => state.effects.worldEffects.filter(({ constructor }) => constructor.name === 'SenseGlint');
const heard = ({ state }) => {
  const names = [];
  const { sound } = state;
  state.sound = (name, options) => { names.push(name); return sound.call(state, name, options); };
  return names;
};
const live = (setup, x, y = 0, type = 'red') => {
  const enemy = foe(setup, x, y, { stays: false, tier: type === 'gold' ? 'legend' : 'elite' });
  enemy.brain.refocus(setup.player);
  Object.assign(enemy, { attackStyle: 'lunge', attackType: type });
  return enemy;
};
const calm = (setup, x, y = 0) => {
  const enemy = foe(setup, x, y, { stays: false });
  enemy.state = 'idle';
  enemy.home = { x: enemy.x, y: enemy.y };
  return enemy;
};
const untilWindup = (setup, enemy, most = 1) => {
  const from = enemy.time;
  while (enemy.state !== 'windup' && enemy.time - from < most) wait(setup, TICK);
  return enemy.time - from;
};

test('all four passives of the first step arrive together, and only there', () => {
  const none = arena().player;
  assert.deepEqual([none.passive, none.zanshin, none.unseen, none.petal].map(Boolean), [false, false, false, false]);
  for (const path of [DUELIST, BLADEMASTER, KENSEI]) {
    const { player } = arena(path);
    assert.deepEqual([player.passive, player.zanshin, player.unseen, player.petal].map(Boolean), [true, true, true, true]);
  }
});

test('Zanshin shows the attack before it starts, in its own color', () => {
  for (const type of ['normal', 'red', 'gold', 'blue']) {
    const setup = arena(DUELIST);
    const names = heard(setup);
    const enemy = live(setup, 90, 0, type);
    enemy.brain.attack(setup.state, true);
    assert.equal(enemy.state, 'chasing');
    assert.equal(setup.player.zanshin.sight.type, type);
    assert.equal(glints(setup).length, 1);
    assert.ok(names.includes('zanshin'));
    near(untilWindup(setup, enemy), lead, TICK * 1.5, type);
    assert.equal(enemy.attackType, type);
  }
});

test('without Zanshin an attack starts at once', () => {
  const setup = arena();
  const enemy = live(setup, 90);
  enemy.brain.attack(setup.state, true);
  assert.equal(enemy.state, 'windup');
  assert.equal(glints(setup).length, 0);
});

test('a feint never glints and is not delayed', () => {
  const setup = arena(DUELIST);
  const names = heard(setup);
  const enemy = live(setup, 90, 0, 'gold');
  enemy.brain.feint.roll = () => true;
  enemy.brain.attack(setup.state);
  assert.equal(enemy.state, 'windup');
  assert.ok(enemy.feintCancelAt !== null);
  assert.equal(glints(setup).length, 0);
  assert.ok(!names.includes('zanshin'));
});

test('Zanshin reads one enemy at a time, and the aimed one wins a tie', () => {
  const pair = (aimed) => {
    const setup = arena(DUELIST);
    const first = live(setup, 90);
    const second = live(setup, -90, 0, 'gold');
    setup.player.lock.take(aimed === 'first' ? first : second);
    aim(setup, 300);
    for (const enemy of [first, second]) Object.assign(enemy, { attackStyle: 'lunge' });
    first.brain.attack(setup.state, true);
    second.brain.attack(setup.state, true);
    return { setup, first, second, sensed: setup.player.zanshin.sight.enemy };
  };
  const one = pair('first');
  assert.equal(one.sensed, one.first);
  assert.equal(one.second.state, 'windup', 'the other one is not held back');
  const two = pair('second');
  assert.equal(two.sensed, two.second);
  const setup = arena(DUELIST);
  const early = live(setup, 90);
  const late = live(setup, -90);
  early.brain.attack(setup.state, true);
  wait(setup, KATANA_SENSES.zanshin.tie + 0.05);
  aim(setup, -300);
  late.brain.attack(setup.state, true);
  assert.equal(setup.player.zanshin.sight.enemy, early);
});

test('a stunned enemy loses the attack that was sensed', () => {
  const setup = arena(DUELIST);
  const enemy = live(setup, 90);
  enemy.brain.attack(setup.state, true);
  enemy.applyParryStagger(1);
  wait(setup, lead + 0.1);
  assert.notEqual(enemy.state, 'windup');
  assert.ok(!enemy.foresight.waiting);
});

test('dungeon bosses are sensed inside their own pauses, never on skills', () => {
  let sensed = 0;
  for (const id of ['matt', 'qyrie', 'terence', 'frank']) {
    const { game, state, player, boss } = bossRoom(id, { classId: 'katana' });
    player.setPath(DUELIST, 0);
    const { perform } = boss;
    const foresee = player.zanshin.foresee.bind(player.zanshin);
    let glint = null;
    player.zanshin.foresee = (enemy, type, world) => {
      const value = foresee(enemy, type, world);
      if (value > 0 && enemy === boss) glint = { at: enemy.time, type };
      return value;
    };
    boss.perform = function (move, held, world, options) {
      const { style, type } = this.moves[move];
      if (style === 'skill' || options?.feint) assert.equal(glint, null, `${move} was foretold`);
      else if (glint) {
        sensed++;
        assert.equal(glint.type, type, move);
        assert.ok(this.time - glint.at <= lead * 2 + TICK * 2, `${move} took ${this.time - glint.at}`);
      }
      glint = null;
      return perform.call(this, move, held, world, options);
    };
    for (let time = 0; time < 25 && boss.alive; time += 0.5) {
      Object.assign(player, { hp: player.maxHp });
      if (Math.hypot(player.x - boss.x, player.y - boss.y) > 180) Object.assign(player, { x: boss.x + 140, y: boss.y });
      run(game, 0.5);
      if (!boss.foresight.waiting) glint = null;
    }
    assert.ok(state.boss === boss);
  }
  assert.ok(sensed > 5, `${sensed} attacks sensed`);
});

test('Unseen keeps enemies calm until the first strike, then wakes those near the target', () => {
  const setup = arena(DUELIST);
  const target = calm(setup, 90);
  const close = calm(setup, 90 + 240, 0);
  const far = calm(setup, 90, 420);
  wait(setup, 2);
  for (const enemy of [target, close, far]) assert.equal(enemy.state, 'idle');
  for (let index = 0; index < 4 && !target.provoked; index++) { tap(setup); wait(setup, 0.4); }
  assert.ok(target.provoked && close.provoked);
  assert.notEqual(close.state, 'idle');
  assert.ok(!far.provoked);
  assert.equal(far.state, 'idle');
});

test('without Unseen the same enemies notice the player', () => {
  const setup = arena();
  const enemy = calm(setup, 90);
  wait(setup, 2);
  assert.notEqual(enemy.state, 'idle');
});

test('an enemy that has walked home forgets the player', () => {
  const setup = arena(DUELIST);
  const enemy = calm(setup, 90);
  Object.assign(enemy, { provoked: true, state: 'returning' });
  setup.player.x += 1500;
  wait(setup, 2);
  assert.equal(enemy.state, 'idle');
  assert.ok(!enemy.provoked);
  setup.player.x = enemy.x - 90;
  wait(setup, 2);
  assert.equal(enemy.state, 'idle');
});

test('quest attackers and enemies without fear still see the player', () => {
  const setup = arena(DUELIST);
  const hunter = calm(setup, 90);
  hunter.hunts = true;
  wait(setup, 2);
  assert.notEqual(hunter.state, 'idle');
  assert.ok(!setup.player.unseen.hides({ provoked: false, hunts: false, fearless: true }));
});

test('Falling Petal lets two hits pass per charge and keeps the charge', () => {
  const setup = arena(DUELIST, { moon: 6 });
  const { player } = setup;
  const enemy = foe(setup, 100);
  const { hp } = player;
  hold(setup);
  wait(setup, 0.5);
  assert.equal(player.petal.left, 2);
  for (const type of ['red', 'gold']) {
    assert.equal(strike(setup, enemy, type).outcome, 'avoided');
    assert.ok(player.heavy.charging);
    wait(setup, 0.3);
  }
  assert.equal(player.petal.left, 0);
  assert.equal(player.hp, hp);
  assert.equal(setup.moon.points, 6);
  assert.equal(player.passive.stacks, 0, 'no reward');
  assert.equal(strike(setup, enemy, 'normal').outcome, 'hit');
  assert.ok(player.hp < hp);
});

test('every new charge brings two new petals, and none help outside a charge', () => {
  const setup = arena(DUELIST, { moon: 6 });
  const { player } = setup;
  const enemy = foe(setup, 100);
  hold(setup);
  wait(setup, 0.5);
  strike(setup, enemy, 'normal');
  assert.equal(player.petal.left, 1);
  release(setup);
  wait(setup, 1);
  assert.equal(strike(setup, enemy, 'normal').outcome, 'hit');
  wait(setup, 1);
  hold(setup);
  wait(setup, 0.5);
  assert.equal(player.petal.left, 2);
  assert.notEqual(strike(setup, enemy, 'blue').outcome, 'avoided', 'blue still lands');
});

test('a petal gives no Flicker reset and no moon', () => {
  const setup = arena(BLADEMASTER, { moon: 2 });
  const { player, game, state, moon } = setup;
  const enemy = foe(setup, 100);
  flicker(setup);
  wait(setup, 1);
  moon.set(2);
  hold(setup);
  wait(setup, 0.5);
  assert.equal(strike(setup, enemy, 'red').outcome, 'avoided');
  assert.equal(moon.points, 2);
  assert.ok(!player.pathSkill.isReady(game.clock));
});

test('a parry sounds like the Swordsman, followed by the slice', () => {
  const setup = arena(DUELIST);
  const enemy = foe(setup, 100, 0);
  const names = heard(setup);
  guard(setup, 0.3);
  strike(setup, enemy, 'gold');
  assert.equal(names.filter((name) => name === 'parry').length, 1);
  assert.ok(names.length > names.indexOf('parry') + 1, names.join());
});

test('the group share is 45%', () => {
  const setup = arena();
  const main = foe(setup, 100);
  const side = foe(setup, 90, 50);
  tap(setup);
  wait(setup, 0.4);
  assert.equal(KATANA_ATTACK.others, 0.45);
  near(lost(setup, side) / lost(setup, main), 0.45, 1e-6);
});

test('the after-images of Falling Petal are drawn even if he never dashed before', () => {
  const setup = arena(DUELIST, { moon: 6 });
  const enemy = foe(setup, 100);
  assert.equal(setup.player.lastDashAt, -Infinity);
  hold(setup);
  wait(setup, 0.5);
  strike(setup, enemy, 'red');
  const effects = setup.state.effects.worldEffects;
  const ghosts = effects.flatMap((effect) => [effect, effect.ghost]).filter((effect) => effect?.constructor.name === 'MoonGhost');
  assert.ok(ghosts.length > 1);
  ghosts.forEach(({ pose }) => assert.ok(Object.values(pose).every(Number.isFinite)));
});

test('the Class page lists the three senses beside Unbroken only once the path is taken', () => {
  const tab = new ClassTab({ id: 'class', label: 'Class' });
  const rect = { x: 0, y: 0, width: 460, height: 530 };
  const details = (path, simple) => {
    const { player } = arena(path);
    const node = tab.nodes(rect, player).find(({ stage }) => stage?.id === 'duelist');
    return tab.lookDetails(node, player, tab.owns(player, node), simple);
  };
  for (const simple of [false, true]) {
    assert.deepEqual(details([], simple).extras, []);
    for (const path of [DUELIST, BLADEMASTER, KENSEI]) {
      const { name, extras } = details(path, simple);
      assert.deepEqual([name, ...extras.map((extra) => extra.name)], ['Unbroken', 'Zanshin', 'Unseen', 'Falling Petal']);
      assert.ok(extras.every(({ text }) => text && !/[{}]|undefined/.test(text)));
    }
  }
});
