import test from 'node:test';
import assert from 'node:assert/strict';
import { onMap } from './helpers/adventure.mjs';
import { run } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const TICK = 1 / 60;
const { immunity } = CONFIG.guide;

const battle = (difficulty, { fighting = true, id = 'stun' } = {}) => {
  const setup = onMap(difficulty);
  const { game, state, player } = setup;
  state.spawner.update = () => {};
  const enemy = state.spawner.createEnemy('elite', { x: player.x + 60, y: player.y });
  Object.assign(enemy, { state: fighting ? 'chasing' : 'idle', update() {} });
  state.enemies = [enemy];
  const { guide } = game;
  guide.reset();
  const definition = guide.definition(id);
  player.lastCombatAt = fighting ? game.clock : -Infinity;
  guide.open(state, { definition, context: { enemy, source: enemy } });
  assert.equal(guide.showingCard, true);
  return { ...setup, enemy, close: () => guide.skipTip(state) };
};

const hit = ({ game, state, player, enemy }, attackType) => CombatSystem.resolveHit(enemy, player, { attackType, clock: game.clock, world: state });

test('after a guide card in battle, attacks land but do nothing and say Immune!', () => {
  for (const difficulty of [1, 2]) {
    for (const type of ['normal', 'red', 'gold', 'blue']) {
      const setup = battle(difficulty);
      const { game, state, player } = setup;
      const played = [];
      const { sound } = state;
      state.sound = (name, options) => { played.push(name); sound.call(state, name, options); };
      setup.close();
      player.hp = 1;
      assert.equal(hit(setup, type).outcome, 'immune', `${type} on ${difficulty}`);
      assert.equal(player.hp, 1);
      assert.equal(player.isStaggered(game.clock), false);
      assert.equal(player.feedback.text, 'Immune!');
      assert.ok(played.includes(immunity.sound));
      assert.equal(DamageSystem.deal(setup.enemy, player, { attackType: 'gold', clock: game.clock, world: state }), 0, 'a hit that skips the usual way');
      player.poison.add(game.clock);
      player.poison.update(player, game.clock + 0.5);
      assert.equal(player.hp, 1, 'poison');
    }
  }
});

test('the immunity is short', () => {
  const setup = battle(1);
  setup.close();
  run(setup.game, immunity.lasts + TICK * 2);
  setup.player.hp = setup.player.maxHp;
  assert.equal(hit(setup, 'normal').outcome, 'hit');
  assert.ok(immunity.lasts >= 1 && immunity.lasts <= 3);
});

test('Apex and cards outside a battle give no immunity', () => {
  for (const setup of [battle(3), battle(1, { fighting: false })]) {
    setup.close();
    setup.player.hp = setup.player.maxHp;
    assert.equal(hit(setup, 'normal').outcome, 'hit');
  }
});

test('a dodge and a guard still count during the immunity', () => {
  const dodging = battle(1);
  dodging.close();
  const { game, player } = dodging;
  player.invincibleUntil = game.clock + 0.2;
  player.lastDashAt = game.clock;
  assert.equal(hit(dodging, 'red').outcome, 'avoided');
  assert.equal(player.counters.dodges.red, 1);
  const guarding = battle(1);
  guarding.close();
  guarding.player.defend = { stance: true, elapsed: 0 };
  assert.equal(hit(guarding, 'gold').outcome, 'defended');
});
