import test from 'node:test';
import assert from 'node:assert/strict';
import { arena, BLADEMASTER, DUELIST, dash, foe, guard, hold, KENSEI, release, strike, tap, wait } from './helpers/ronin.mjs';
import { run, seedRandom } from './helpers/headless.mjs';
import { KATANA_BODY } from '../data/katana/figure.js';
import { MOON } from '../data/katana/moon.js';
import { DUNGEON_TIERS } from '../data/enemies.js';
import { MoonGauge } from '../entities/katana/MoonGauge.js';
import { CombatSystem } from '../systems/CombatSystem.js';

const LOOKS = { ronin: [], duelist: DUELIST, blademaster: BLADEMASTER, kensei: KENSEI };
const heard = ({ game }) => {
  const names = [];
  const { play } = game.audio;
  game.audio.play = (name, options) => { names.push(name); return play.call(game.audio, name, options); };
  return names;
};
const steady = (player) => {
  const { motion, figure, gauge, threads } = player.body;
  const numbers = [player.x, player.y, player.body.facing, ...Object.values(motion.shown(0)), gauge.spot?.x ?? 0, gauge.spot?.y ?? 0, gauge.lit, gauge.radius];
  const cloth = JSON.stringify([figure.cloth.map(({ points }) => points), figure.tail?.points ?? [], threads.threads ?? []]);
  return numbers.every(Number.isFinite) && !cloth.includes('null');
};

for (const [look, path] of Object.entries(LOOKS)) {
  test(`every tick of a wild fight can be drawn as ${look}, and the body stays in one piece`, () => {
    const setup = arena(path, { minors: path.length > 1 ? 4 : 0, seed: 31 + path.length, moon: 6 });
    const { game, player, state } = setup;
    seedRandom(77 + path.length);
    const random = () => Math.random();
    foe(setup, 120, 0, { stays: false });
    foe(setup, -160, 60, { tier: 'legend', stays: false });
    const moves = [
      () => tap(setup), () => tap(setup), () => hold(setup), () => release(setup), () => dash(setup), () => guard(setup),
      () => player.pathSkill?.use(game.clock, state, { x: 1, y: 0 }),
      () => strike(setup, state.enemies[0], ['normal', 'red', 'gold', 'blue'][Math.floor(random() * 4)]),
      () => Object.assign(game.input.mouse, { x: 1280 * random(), y: 720 * random() }),
      () => { player.pathSkill?.reset?.(); if (player.pathSkill) player.pathSkill.readyAt = 0; },
      () => player.moon.set(Math.floor(random() * 7)),
    ];
    for (let turn = 0; turn < 110; turn++) {
      moves[Math.floor(random() * moves.length)]();
      for (let tick = 0; tick < 4; tick++) {
        run(game, 1 / 60);
        game.render();
        assert.ok(steady(player), `turn ${turn}`);
      }
      player.hp = player.maxHp;
    }
    release(setup);
    wait(setup, 2);
    assert.ok(player.alive && state.enemies.length === 2);
  });
}

test('the hum of a charge starts and ends with it, and the world around grows quieter with every phase', () => {
  const setup = arena([], { moon: 6 });
  const { player, game } = setup;
  assert.equal(player.heldSound(game.clock), null);
  assert.equal(player.hush(game.clock), 0);
  hold(setup);
  wait(setup, 0.3);
  const seen = [];
  for (let phase = 0; phase < 4; phase++) {
    const { name, level } = player.heldSound(game.clock);
    assert.equal(name, 'moonCharge');
    seen.push([level, player.hush(game.clock)]);
    wait(setup, [0.5, 0.5, 0.35, 0.1][phase]);
  }
  seen.slice(1).forEach(([level, hush], index) => assert.ok(level >= seen[index][0] && hush >= seen[index][1], String(seen)));
  release(setup);
  assert.equal(player.heldSound(game.clock), null);
  assert.equal(player.hush(game.clock), 0);
  hold(setup);
  wait(setup, 0.5);
  strike(setup, foe(setup, 80), 'red');
  wait(setup, 1 / 60);
  assert.equal(player.heldSound(game.clock), null, 'a stagger ends the charge and its hum');
});

test('the katana sounds different on armor, stone, ice and wood', () => {
  const { player } = arena();
  const on = (material) => CombatSystem.hitSound(player, 'normal', { tier: { material } });
  const materials = [...new Set(Object.values(DUNGEON_TIERS).map(({ material }) => material).filter(Boolean))];
  const known = materials.filter((material) => on(material) !== on(undefined));
  assert.deepEqual(known.sort(), ['armor', 'ice', 'stone', 'wood']);
  assert.equal(CombatSystem.hitSound(player, 'heavy'), 'moonHit');
});

test('the blade goes home with a slide and a click once the fight is over, and only once', () => {
  const setup = arena();
  const names = heard(setup);
  tap(setup);
  wait(setup, 0.6);
  assert.ok(setup.player.body.motion.armed);
  assert.ok(!names.includes('sheathClick'));
  wait(setup, KATANA_BODY.calm + 4);
  assert.deepEqual(names.filter((name) => name.startsWith('sheath')), ['sheathSlide', 'sheathClick']);
  assert.ok(!setup.player.body.motion.armed);
  wait(setup, 4);
  assert.equal(names.filter((name) => name === 'sheathClick').length, 1);
});

test('the moon never rests on the sheath, whichever way the player looks', () => {
  const { place } = MOON.gauge;
  const gauge = new MoonGauge();
  for (let turn = 0; turn < 720; turn += 3) {
    const sheath = (turn * Math.PI) / 180;
    const { x, y } = gauge.goal({ x: 0, y: 0, angle: 0, charging: false, sheath });
    const at = Math.atan2(y - Math.sin(gauge.time * 1.7) * 1.6, x);
    const gap = Math.abs(Math.atan2(Math.sin(at - sheath), Math.cos(at - sheath)));
    assert.ok(gap >= (place.clear * Math.PI) / 180 * 0.93, `${turn}: ${gap}`);
    assert.ok(Math.hypot(x, y) > place.distance - 4);
  }
});

test('the ultimate starts and ends with the blade at home', () => {
  const setup = arena(KENSEI);
  const { player, game, state } = setup;
  foe(setup, 120);
  tap(setup);
  wait(setup, 0.3);
  assert.ok(player.body.motion.armed);
  player.ultimate.charge = 1;
  player.ultimate.readyAt = -Infinity;
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
  wait(setup, 0.2);
  assert.ok(state.ultimateScene);
  for (let second = 0; second < 80 && state.ultimateScene; second++) {
    wait(setup, 0.1);
    game.render();
  }
  assert.equal(state.ultimateScene, null);
  assert.ok(!player.body.motion.armed);
  assert.ok(player.moon.full);
});
