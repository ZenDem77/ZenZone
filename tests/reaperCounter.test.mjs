import test from 'node:test';
import assert from 'node:assert/strict';
import { DEATH, LAUGHING, arena, chain, cut, dash, foe, slash, tap, wait } from './helpers/reaper.mjs';
import { SCYTHE_ATTACK } from '../data/reaper/combat.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { WoundSystem } from '../systems/WoundSystem.js';

const watch = (setup) => {
  const landed = [];
  const { landStrike } = setup.player;
  setup.player.landStrike = (settings, plan, ...rest) => { landed.push(plan.id ?? 'swing'); return landStrike.call(setup.player, settings, plan, ...rest); };
  return landed;
};
const strike = ({ game, state, player }, enemy, type) => CombatSystem.resolveHit(enemy, player, { attackType: type, clock: game.clock, world: state });
const dodge = (setup, enemy) => {
  dash(setup);
  assert.equal(strike(setup, enemy, 'red').outcome, 'avoided');
  wait(setup, 0.3);
};
const ready = (keys, path = LAUGHING) => {
  const setup = arena(path);
  const enemy = foe(setup, 90);
  const landed = watch(setup);
  chain(setup, keys);
  return { setup, enemy, landed, chain: setup.player.chain };
};

test('a perfect dodge in the middle of a combo counts as its next step', () => {
  for (const [before, after, last] of [['LL', 'E', 'wound2'], ['LLL', 'EE', 'butchery3'], ['LLLE', 'E', 'butchery3'], ['LLE', 'E', 'wound2'], ['LLLEE', 'E', 'butchery3'], ['L', 'EE', 'wound2'], ['L', 'LE', 'wound2'], ['L', 'LLEE', 'butchery3']]) {
    const { setup, enemy, landed } = ready(before);
    dodge(setup, enemy);
    chain(setup, after);
    assert.equal(landed.at(-1), last, `${before} dodge ${after}`);
    assert.equal(landed.filter((id) => id === last).length, 1);
    if (last === 'wound2') assert.ok(WoundSystem.isOpen(enemy));
  }
});

test('the cut after a counter carries the damage and the blood of the cut it skipped', () => {
  const spent = (counters) => {
    const { setup, enemy, chain: combo } = ready('LLL');
    const { blood } = setup.player;
    const before = { hp: enemy.hp, blood: blood.share };
    if (counters) combo.counter();
    chain(setup, counters ? 'EE' : 'EEE');
    return { damage: before.hp - enemy.hp, blood: blood.share - before.blood };
  };
  const [plain, countered] = [spent(false), spent(true)];
  assert.ok(Math.abs(plain.damage / countered.damage - 1) < 0.02, `${plain.damage} ${countered.damage}`);
  assert.ok(Math.abs(plain.blood - countered.blood) < 1e-6);
});

test('a hook counts as a step too, a dash past nothing does not, and only one step waits at a time', () => {
  const { setup, enemy, chain: combo } = ready('LLL');
  setup.player.rewardDefense(setup.game.clock, setup.state);
  assert.equal(combo.gift, true);
  assert.deepEqual(setup.player.sign.marks.map(({ kind }) => kind), ['click', 'click', 'click', 'counter']);
  setup.player.rewardDefense(setup.game.clock, setup.state);
  assert.equal(combo.steps.length, 4);
  const other = ready('LLL');
  dash(other.setup);
  wait(other.setup, 0.3);
  assert.equal(other.chain.gift, false);
  assert.ok(enemy.alive);
});

test('without a combo a counter only opens Payback, and the plain class gets no step', () => {
  const none = ready('');
  dodge(none.setup, none.enemy);
  assert.equal(none.chain.gift, false);
  chain(none.setup, 'EE');
  assert.equal(none.landed.at(-1), 'wound2');
  const plain = ready('LL', []);
  dodge(plain.setup, plain.enemy);
  assert.equal(plain.chain.gift, false);
});

test('a dash before the cut lands gives the step back', () => {
  const { setup, landed, chain: combo } = ready('LLLEE');
  cut(setup);
  assert.equal(combo.open, false);
  dash(setup);
  wait(setup, 0.3);
  assert.equal(combo.step, 'butchery2');
  assert.equal(landed.includes('butchery3'), false);
  slash(setup);
  assert.equal(landed.at(-1), 'butchery3');
  const swings = ready('L');
  tap(swings.setup);
  dash(swings.setup);
  wait(swings.setup, 0.3);
  assert.equal(swings.chain.step, 'click1');
});

test('a dash after the cut landed takes nothing back', () => {
  const { setup, chain: combo } = ready('LLE');
  dash(setup);
  wait(setup, 0.2);
  assert.equal(combo.step, 'wound1');
});

test('a red hit takes one step and a gold hit two, and the combo waits out the stun', () => {
  for (const [keys, type, left] of [['LLLEE', 'red', 'butchery1'], ['LLLEE', 'gold', 'click3'], ['LLLE', 'gold', 'click2'], ['LLE', 'red', 'click2'], ['LL', 'red', 'click1'], ['LLL', 'gold', 'click1'], ['LL', 'gold', null], ['L', 'red', null], ['LLL', 'normal', 'click3']]) {
    const { setup, enemy, chain: combo } = ready(keys);
    strike(setup, enemy, type);
    assert.equal(combo.step, left, `${keys} ${type}`);
    assert.equal(setup.player.sign.word?.text === 'Dropped', left === null, `${keys} ${type}`);
    if (!left || type === 'normal') continue;
    wait(setup, (type === 'red' ? 0.7 : 1.4) + SCYTHE_ATTACK.grace - 0.2);
    assert.equal(combo.step, left, 'still waiting');
  }
});

test('a hit takes the waiting step of a counter first', () => {
  const { setup, enemy, chain: combo } = ready('LLL');
  dodge(setup, enemy);
  assert.equal(combo.gift, true);
  setup.player.onHurt('red', setup.game.clock, setup.state);
  assert.equal(combo.gift, false);
  assert.equal(combo.step, 'click3');
  assert.equal(combo.steps.length, 3);
});

test('a slipped Payback or Encore can start again', () => {
  const pay = ready('');
  dodge(pay.setup, pay.enemy);
  chain(pay.setup, 'E');
  pay.setup.player.onHurt('red', pay.setup.game.clock, pay.setup.state);
  chain(pay.setup, 'EE');
  assert.deepEqual(pay.landed, ['wound1', 'wound1', 'wound2']);
  const again = ready('', DEATH);
  again.chain.earned = true;
  again.chain.encore(again.setup.game.clock, 3);
  chain(again.setup, 'E');
  again.setup.player.onHurt('red', again.setup.game.clock, again.setup.state);
  chain(again.setup, 'EEE');
  assert.deepEqual(again.landed, ['butchery1', 'butchery1', 'butchery2', 'butchery3']);
});

test('during Agony Divine a red hit takes no step and a gold hit only one', () => {
  for (const [keys, type, left] of [['LLLEE', 'red', 'butchery2'], ['LLLEE', 'gold', 'butchery1'], ['LL', 'red', 'click2'], ['L', 'red', 'click1'], ['L', 'gold', null]]) {
    const { setup, enemy, chain: combo } = ready(keys, DEATH);
    setup.player.ultimate.until = setup.game.clock + 12;
    strike(setup, enemy, type);
    assert.equal(combo.step, left, `${keys} ${type}`);
  }
});

test('during Agony Divine a cut that a red hit stops can be done again', () => {
  const { setup, enemy, landed, chain: combo } = ready('LLLEE', DEATH);
  setup.player.ultimate.until = setup.game.clock + 12;
  cut(setup);
  assert.equal(combo.open, false);
  strike(setup, enemy, 'red');
  assert.equal(combo.step, 'butchery2');
  assert.equal(landed.includes('butchery3'), false);
  wait(setup, 0.6);
  slash(setup);
  assert.equal(landed.at(-1), 'butchery3');
});
