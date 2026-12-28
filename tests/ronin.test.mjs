import test from 'node:test';
import assert from 'node:assert/strict';
import { BLADEMASTER, DUELIST, KENSEI, aim, arena, dash, flicker, foe, guard, hold, lost, release, strike, tap, textBoxes, wait } from './helpers/ronin.mjs';
import { KATANA_ATTACK, KATANA_HEAVY, KATANA_PARRY } from '../data/katana/combat.js';
import { MOON } from '../data/katana/moon.js';
import { CONFIG } from '../data/config.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

const near = (actual, expected, message = '', slack = 1e-6) => assert.ok(Math.abs(actual - expected) <= slack * Math.max(1, Math.abs(expected)), `${message} ${actual} != ${expected}`);
const CUT = KATANA_ATTACK.cuts[0].multiplier;
const [NONE, CRESCENT, HALF, FULL] = KATANA_HEAVY.phases.map(({ multiplier }) => multiplier);
const total = (list) => list.reduce((sum, value) => sum + value, 0);

test('four cuts follow each other, the last one is stronger, reaches all around and lights the moon', () => {
  const setup = arena();
  const front = foe(setup, 100);
  const behind = foe(setup, -120);
  KATANA_ATTACK.cuts.forEach((cut, index) => {
    const before = [lost(setup, front), lost(setup, behind)];
    tap(setup);
    wait(setup, 0.55);
    near(lost(setup, front) - before[0], cut.multiplier, `cut ${index + 1}`);
    near(lost(setup, behind) - before[1], cut.last ? cut.multiplier * KATANA_ATTACK.others : 0, `behind ${index + 1}`);
    assert.equal(setup.moon.points, [0, 0, 1, 2][index], 'the third and the fourth cut each give one');
  });
});

test('the chain starts over after a pause, and a miss gives no moon', () => {
  const setup = arena();
  foe(setup, 100);
  tap(setup);
  wait(setup, 0.55);
  assert.equal(setup.player.combo.next, 1);
  wait(setup, KATANA_ATTACK.restart);
  tap(setup);
  wait(setup, 0.55);
  assert.equal(setup.player.combo.next, 1);
  setup.state.enemies = [];
  for (let index = 0; index < 3; index++) { tap(setup); wait(setup, 0.55); }
  assert.equal(setup.moon.points, 0);
});

test('everyone but the main target takes less from cuts and Moon Draw', () => {
  const setup = arena([], { moon: 6 });
  const enemies = [foe(setup, 100), foe(setup, 84, 74), foe(setup, 84, -74)];
  tap(setup);
  wait(setup, 0.55);
  near(lost(setup, enemies[0]), CUT);
  near(lost(setup, enemies[1]), CUT * 0.45);
  hold(setup);
  wait(setup, 0.87);
  release(setup);
  near(lost(setup, enemies[0]), CUT + FULL);
  near(lost(setup, enemies[1]), (CUT + FULL) * 0.45);
  near(lost(setup, enemies[2]), (CUT + FULL) * 0.45);
});

test('Moon Draw spends exactly the phase the charge reached and reaches farther with every phase', () => {
  const cases = [[0, 0.32, NONE, 0], [2, 0.32, CRESCENT, 0], [3, 0.32, CRESCENT, 1], [4, 0.32, CRESCENT, 2], [4, 0.5, HALF, 0], [6, 0.32, CRESCENT, 4], [6, 0.5, HALF, 2], [6, 0.68, FULL, 0]];
  for (const [moon, held, multiplier, left] of cases) {
    const setup = arena([], { moon });
    const enemy = foe(setup, 120);
    hold(setup);
    wait(setup, held);
    release(setup);
    near(lost(setup, enemy), multiplier, `${moon} points, ${held}s`);
    assert.equal(setup.moon.points, left, `${moon} points, ${held}s`);
  }
  KATANA_HEAVY.phases.forEach(({ reach, time }, phase) => {
    const setup = arena([], { moon: MOON.phases[phase].points });
    const radius = 24;
    const inside = foe(setup, 24 + reach + radius - 6);
    const outside = foe(setup, 24 + reach + inside.radius + 6);
    Object.assign(inside, { radius });
    hold(setup);
    wait(setup, time + 0.03);
    release(setup);
    assert.ok(lost(setup, inside) > 0, `${phase} reaches`);
    assert.equal(lost(setup, outside), 0, `${phase} stops`);
  });
});

test('each moon reached while charging clicks once, twice as loud as in the scenes', () => {
  const setup = arena([], { moon: 6 });
  const heard = [];
  setup.state.sound = (name, options) => { if (name.startsWith('moonPush')) heard.push([name, options.gain]); };
  hold(setup);
  wait(setup, 1);
  assert.deepEqual(heard, [['moonPush1', 2], ['moonPush2', 2], ['moonPush3', 2]]);
});

test('letting go early gives a cut, and dashing keeps the charge', () => {
  const setup = arena([], { moon: 6 });
  const enemy = foe(setup, 100);
  hold(setup);
  wait(setup, 0.25);
  release(setup);
  wait(setup, 0.2);
  near(lost(setup, enemy), CUT);
  assert.equal(setup.moon.points, 6);
  wait(setup, 1);
  hold(setup);
  wait(setup, 0.6);
  Object.assign(setup.game.input.mouse, { x: 640 - 300, y: 360 });
  dash(setup);
  assert.ok(setup.player.heavy.charging);
  wait(setup, 0.45);
  release(setup);
  assert.equal(setup.moon.points, 0);
});

test('a charge slows the player to its own share', () => {
  const setup = arena();
  const { player, game } = setup;
  const free = player.moveSpeed(game.clock);
  assert.equal(free, 215);
  hold(setup);
  wait(setup, 0.3);
  assert.ok(player.heavy.charging);
  near(player.moveSpeed(game.clock), free * KATANA_HEAVY.moveShare);
});

test('the last 0.15 seconds make a parry perfect, and only one of the two texts shows', () => {
  const { window } = CONFIG.defend;
  for (const [held, perfect] of [[window, false], [KATANA_PARRY.perfect + 1 / 60, false], [KATANA_PARRY.perfect, true], [0.02, true]]) {
    const setup = arena();
    const enemy = foe(setup, 90);
    const stuns = [];
    enemy.applyParryStagger = (duration) => stuns.push(duration);
    setup.player.dashCharges = 0;
    guard(setup, held);
    assert.equal(strike(setup, enemy, 'gold').outcome, 'defended');
    const kind = perfect ? 'perfect' : 'normal';
    assert.equal(setup.player.feedback.text, KATANA_PARRY.text[kind], `${held}`);
    assert.deepEqual(stuns, [KATANA_PARRY.stun[kind]], `${held}`);
    assert.equal(setup.moon.points, perfect ? MOON.gains.perfect : MOON.gains.parry, `${held}`);
    near(lost(setup, enemy), 1, `${held}`);
    assert.equal(setup.player.dashCharges, 1);
    assert.ok(setup.player.isInvincible(setup.game.clock));
    wait(setup, 0.3);
    assert.ok(setup.player.x > enemy.x + enemy.radius, 'ends behind the attacker');
  }
});

test('the parry text never covers the damage number, from any side and at any edge of the view', () => {
  const cases = ['common', 'elite', 'legend'].flatMap((tier) => [0, 1, 2, 3, 4, 5, 6, 7].map((turn) => ({ tier, turn })));
  const edges = ['top', 'left', 'right'].flatMap((edge) => [0, 2, 4, 6].map((turn) => ({ tier: 'elite', turn, edge })));
  for (const held of [CONFIG.defend.window, 0.02]) {
    for (const { tier, turn, edge } of [...cases, ...edges]) {
      const setup = arena();
      const { game, state, player } = setup;
      const angle = (turn * Math.PI) / 4;
      const enemy = foe(setup, Math.cos(angle) * 90, Math.sin(angle) * 90, { tier });
      const bounds = state.camera.visibleBounds();
      if (edge === 'top') bounds.top = player.y - 120;
      if (edge === 'left') bounds.left = player.x - 60;
      if (edge === 'right') bounds.right = player.x + 60;
      if (edge) state.camera.visibleBounds = () => bounds;
      player.dashCharges = 0;
      guard(setup, held);
      assert.equal(strike(setup, enemy, 'gold').outcome, 'defended');
      const { text } = player.feedback;
      let seen = 0;
      for (let frame = 0; frame < 66; frame += 2) {
        const [label] = textBoxes((ctx) => player.renderFeedback(ctx, game.clock));
        const numbers = textBoxes((ctx) => state.damageNumbers.render(ctx));
        const from = `${text} ${tier} turn ${turn} edge ${edge} frame ${frame}`;
        if (label) {
          seen++;
          for (const number of numbers) assert.ok(label.right < number.left || label.left > number.right || label.bottom < number.top || label.top > number.bottom, `${from} covers ${number.text}`);
          assert.ok(label.left >= bounds.left && label.right <= bounds.right && label.top >= bounds.top, `${from} leaves the view`);
        }
        wait(setup, 1 / 30);
      }
      assert.ok(seen > 15, `${text} shows long enough`);
    }
  }
});

test('texts over the player are drawn above tree tops and characters, once', () => {
  const setup = arena();
  const { game, state, player } = setup;
  const order = [];
  const enemy = foe(setup, 90);
  enemy.renderOver = () => order.push('enemy');
  state.map.renderCanopy = () => order.push('trees');
  state.damageNumbers.render = () => order.push('numbers');
  player.renderFeedback = () => order.push('text');
  state.render(game.canvas.getContext('2d'));
  assert.deepEqual(order, ['enemy', 'trees', 'text', 'numbers']);
});

test('a parry ends beside the attacker when the way behind is blocked, and still counts with every way blocked', () => {
  const setup = arena();
  const enemy = foe(setup, 90);
  const { player, state } = setup;
  const wall = enemy.x + enemy.radius + 20;
  state.map.blocksCircle = ({ x, radius }) => x + radius > wall;
  state.map.blocksEntity = state.map.blocksCircle;
  const free = player.freeDistance.bind(player);
  player.freeDistance = (direction, distance, world) => (player.x + direction.x * distance + player.radius > wall ? Math.min(distance, 20) : free(direction, distance, world));
  guard(setup);
  strike(setup, enemy, 'gold');
  wait(setup, 0.3);
  assert.ok(player.x + player.radius <= wall + 1, `${player.x}`);
  assert.ok(Math.hypot(player.x - enemy.x, player.y - enemy.y) >= enemy.radius + player.radius - 1);
});

test('only red and gold hits cost moon', () => {
  for (const [type, left] of [['normal', 6], ['red', 4], ['gold', 0]]) {
    const setup = arena([], { moon: 6 });
    strike(setup, foe(setup, 100), type);
    assert.equal(setup.moon.points, left, type);
  }
});

test('a perfect dodge gives moon, and the next attack is a dash cut that keeps the chain', () => {
  const setup = arena();
  const enemy = foe(setup, 100);
  const { player } = setup;
  tap(setup);
  wait(setup, 0.55);
  assert.equal(player.combo.next, 1);
  Object.assign(setup.game.input.mouse, { x: 640 - 300 });
  dash(setup);
  strike(setup, enemy, 'red');
  assert.equal(setup.moon.points, MOON.gains.dodge);
  strike(setup, enemy, 'red');
  assert.equal(setup.moon.points, MOON.gains.dodge, 'one attack counts once');
  wait(setup, 0.3);
  Object.assign(player, { x: enemy.x - 260, y: enemy.y });
  aim(setup, 300);
  const before = lost(setup, enemy);
  tap(setup);
  wait(setup, 0.4);
  near(lost(setup, enemy) - before, KATANA_ATTACK.lunge.multiplier);
  assert.equal(player.combo.next, 1);
  assert.ok(player.x > enemy.x - 200, 'lunged');
  assert.ok(player.x + player.radius <= enemy.x - enemy.radius + 1, 'stops before the enemy');
});

test('Unbroken grows with perfect defenses, a red hit takes one, a gold hit three, and time takes all', () => {
  const setup = arena(DUELIST);
  const { player, game, state } = setup;
  const enemy = foe(setup, 100);
  for (let index = 1; index <= 7; index++) {
    player.passive.onDefense(game.clock, state);
    near(player.passive.damageDealt(), 1 + 0.03 * Math.min(5, index));
  }
  strike(setup, enemy, 'normal');
  near(player.passive.damageDealt(), 1.15);
  strike(setup, enemy, 'red');
  assert.equal(player.passive.stacks, 4);
  strike(setup, enemy, 'gold');
  assert.equal(player.passive.stacks, 1);
  near(player.passive.damageDealt(), 1.03);
  wait(setup, 2);
  strike(setup, enemy, 'gold');
  assert.equal(player.passive.damageDealt(), 1);
  wait(setup, 2);
  player.passive.onDefense(game.clock, state);
  wait(setup, 14.9);
  near(player.passive.damageDealt(), 1.03);
  wait(setup, 0.2);
  assert.equal(player.passive.damageDealt(), 1);
  const improved = arena(DUELIST, { minors: 1 });
  improved.player.passive.onDefense(improved.game.clock, improved.state);
  near(improved.player.passive.damageDealt(), 1.04);
});

test('Flicker crosses toward the cursor, cuts the main target fully and others for less, and slips through one attack', () => {
  const setup = arena(BLADEMASTER);
  const { player, game, state } = setup;
  aim(setup, 100);
  const inside = [foe(setup, 100), foe(setup, 200, 50)];
  const outside = foe(setup, 100, 130);
  const from = player.x;
  flicker(setup);
  assert.ok(player.x > inside[0].x && player.x - from <= 260);
  near(lost(setup, inside[0]), 1.1);
  near(lost(setup, inside[1]), 1.1 * 0.45);
  assert.equal(lost(setup, outside), 0);
  assert.ok(player.pathSkill.cooldownRemaining(game.clock) > 13);
  strike(setup, inside[0], 'red');
  assert.equal(player.feedback.text, 'Perfect dodge!');
  assert.ok(player.pathSkill.isReady(game.clock));
  assert.equal(setup.moon.points, MOON.gains.flicker + MOON.gains.dodge);
  flicker(setup);
  wait(setup, 0.6);
  strike(setup, inside[0], 'red');
  assert.equal(player.pathSkill.extraUses(game.clock).left, 1, 'a hit after the window changes nothing');
});

test('Flicker hits the enemy closest to the cursor fully, wherever he lands', () => {
  [[90, 0], [230, 1]].forEach(([reach, aimed]) => {
    const setup = arena(BLADEMASTER);
    aim(setup, reach);
    const enemies = [foe(setup, 90, 20), foe(setup, 230, -20)];
    flicker(setup);
    near(lost(setup, enemies[aimed]), 1.1);
    if (aimed) near(lost(setup, enemies[0]), 1.1 * 0.45);
  });
});

test('Flicker aimed at an enemy lands behind them, never inside, and keeps to its range', () => {
  const crossed = (reach, ...spots) => {
    const setup = arena(BLADEMASTER);
    aim(setup, reach);
    const enemies = spots.map((x) => foe(setup, x));
    const from = setup.player.x;
    flicker(setup);
    near(Math.max(...enemies.map((enemy) => lost(setup, enemy))), 1.1);
    return { went: setup.player.x - from, room: enemies[0].radius + setup.player.radius };
  };
  const one = crossed(140, 140);
  assert.ok(one.went >= 140 + one.room && one.went < 140 + one.room + 12, `went ${one.went}`);
  const two = crossed(120, 120, 178);
  assert.ok(two.went >= 178 + two.room && two.went <= 260, `went ${two.went}`);
  const far = crossed(300, 100);
  near(far.went, 260, 'the range still counts', 0.02);
});

test('Moonless Night hits everyone around equally and leaves a full moon', () => {
  const setup = arena(KENSEI);
  const { player, game, state } = setup;
  const inside = [foe(setup, 100), foe(setup, -300), foe(setup, 0, 425)];
  const outside = foe(setup, 480);
  player.ultimate.charge = 1;
  player.ultimate.aim(state);
  player.ultimate.land(game.clock, state);
  inside.forEach((enemy) => near(lost(setup, enemy), 10));
  assert.equal(lost(setup, outside), 0);
  assert.ok(setup.moon.full);
});

test('the moon and Unbroken survive saving, and broken numbers are ignored', () => {
  const setup = arena(DUELIST, { moon: 5 });
  const { player, game, state } = setup;
  player.passive.onDefense(game.clock, state);
  player.passive.onDefense(game.clock, state);
  const saved = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, game.clock)));
  const other = arena(DUELIST);
  SnapshotSystem.restorePlayer(other.player, saved, other.game.clock);
  assert.equal(other.moon.points, 5);
  near(other.player.passive.damageDealt(), 1.06);
  for (const moon of [undefined, null, 'x', -4, 99, NaN]) {
    SnapshotSystem.restorePlayer(other.player, { ...saved, moon, buffs: { passive: { left: 5, stacks: moon } } }, other.game.clock);
    assert.ok(Number.isInteger(other.moon.points) && other.moon.points >= 0 && other.moon.points <= 6);
    assert.ok(other.player.passive.damageDealt() <= 1.15);
  }
});

test('Bright Moon raises only a full draw, and every minor changes its number', () => {
  const setup = arena(DUELIST, { minors: 2, moon: 6 });
  const enemy = foe(setup, 100);
  hold(setup);
  wait(setup, 0.87);
  release(setup);
  near(lost(setup, enemy), 5);
  const { player } = arena(KENSEI, { minors: 4 });
  assert.equal(player.pathSkill.settings.distance, 330);
  assert.equal(player.pathSkill.settings.multiplier, 1.4);
  assert.equal(player.passive.settings.share, 0.04);
  assert.equal(total(player.heavy.settings.phases.map(({ multiplier }) => multiplier)), total(KATANA_HEAVY.phases.map(({ multiplier }) => multiplier)));
});
