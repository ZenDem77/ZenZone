import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, arena, clicks, dash, foe, near, wait } from './helpers/dagger.mjs';
import { recorder } from './helpers/recorder.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { DAGGER_WIRE_EXTRAS } from '../data/dagger/extras.js';
import { DAGGER_LOOPS, DAGGER_SOUNDS } from '../data/dagger/sounds.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { CONFIG } from '../data/config.js';
import { SkyStrike } from '../effects/dagger/SkyStrike.js';
import { DAGGER_WIRE_ART } from '../data/dagger/wire.js';
import { SonicRing } from '../effects/dagger/SonicRing.js';
import { Comfort } from '../systems/Comfort.js';

const TICK = 1 / 60;
const { liveWire: WIRE, neverThere: NEVER } = DAGGER_WIRE_EXTRAS;
const calm = Comfort.reduceFlashes;
afterEach(() => { Comfort.reduceFlashes = calm; });

const holdDash = (setup) => {
  setup.game.input.mouse.buttons.add('Mouse2');
  dash(setup);
};

const letGo = ({ game }) => game.input.mouse.buttons.delete('Mouse2');
const steer = ({ game }, on = true) => (on ? game.input.keysDown.add('KeyD') : game.input.keysDown.delete('KeyD'));

const charged = (path = STEPS.shadowbound, options = {}) => {
  const setup = arena(path, options);
  Comfort.reduceFlashes = options.calm ?? false;
  wait(setup, 1);
  holdDash(setup);
  wait(setup, WIRE.hold + 0.05);
  letGo(setup);
  return setup;
};

const heard = ({ state }) => {
  const names = [];
  const { sound } = state;
  state.sound = (name, options) => { names.push(name); sound.call(state, name, options); };
  return names;
};

const added = ({ state }, type) => {
  const found = [];
  const { add } = state.effects;
  state.effects.add = (effect) => { if (effect instanceof type) found.push(effect); return add.call(state.effects, effect); };
  return found;
};

test('dash held for 0.5s calls the lightning, and a tap is only a dash', () => {
  assert.equal(WIRE.hold, 0.5);
  const setup = arena(STEPS.shadowbound);
  wait(setup, 1);
  const from = setup.player.x;
  holdDash(setup);
  wait(setup, 0.2);
  assert.ok(setup.player.x - from > 100, 'the press still dashes at once');
  wait(setup, 0.2);
  assert.equal(setup.player.liveWire.active, false, 'not yet');
  wait(setup, 0.15);
  assert.equal(setup.player.liveWire.active, true);
  const tapped = arena(STEPS.shadowbound);
  wait(tapped, 1);
  dash(tapped);
  wait(tapped, 1.5);
  assert.equal(tapped.player.liveWire.active, false);
  const early = arena(STEPS.shadowbound);
  wait(early, 1);
  holdDash(early);
  wait(early, 0.35);
  letGo(early);
  wait(early, 1);
  assert.equal(early.player.liveWire.active, false, 'let go too early');
});

test('the lightning adds 1000 px a second for 3s, with the button let go', () => {
  assert.deepEqual([WIRE.bonus, WIRE.lasts], [1000, 3]);
  const setup = charged();
  const { player, game } = setup;
  steer(setup);
  wait(setup, 0.2);
  const from = player.x;
  wait(setup, 1);
  assert.ok(near(player.x - from, player.stat('moveSpeed') + 1000, 21), `${player.x - from}`);
  wait(setup, 1.6);
  assert.equal(player.liveWire.active, true);
  wait(setup, 0.3);
  assert.equal(player.liveWire.active, false);
  assert.equal(player.moveSpeed(game.clock), player.stat('moveSpeed'));
});

test('when it ends, dash takes its usual 0.8s to come back', () => {
  const setup = charged();
  const { player, game } = setup;
  wait(setup, 2.8);
  assert.equal(player.dashCharges, CONFIG.dash.charges, 'ready while the lightning lasts');
  while (player.liveWire.active) wait(setup, TICK);
  assert.equal(player.dashCharges, 0);
  assert.ok(near(player.dashCooldownEndsAt - game.clock, CONFIG.dash.cooldown, TICK * 1.5));
  assert.equal(CONFIG.dash.cooldown, 0.8);
  holdDash(setup);
  wait(setup, 1.5);
  assert.equal(player.liveWire.active, false, 'a press without a dash calls nothing');
  letGo(setup);
  dash(setup);
  assert.equal(player.isDashing(game.clock), true);
});

test('it needs no full bar, and a full bar alone changes nothing', () => {
  assert.equal(charged(STEPS.shadowbound, { current: 0 }).player.liveWire.active, true);
  const setup = arena(STEPS.stormbound, { current: 1 });
  assert.equal(setup.player.moveSpeed(setup.game.clock), setup.player.stat('moveSpeed'));
  assert.equal(arena([]).player.liveWire, null);
});

test('no lightning in a fight: the hold starts to count when the fight is over', () => {
  const setup = arena(STEPS.shadowbound);
  const enemy = foe(setup, 600);
  enemy.state = 'chasing';
  holdDash(setup);
  wait(setup, 2);
  assert.equal(setup.player.liveWire.active, false);
  setup.state.enemies = [];
  wait(setup, 0.4);
  assert.equal(setup.player.liveWire.active, false);
  wait(setup, 0.2);
  assert.equal(setup.player.liveWire.active, true);
  const { game, player, state } = zenRoom(2, { classId: 'dagger', path: STEPS.shadowbound, level: 60 });
  holdDash({ game, player, state });
  wait({ game, player, state }, 1.5);
  assert.equal(player.liveWire.active, false, 'never in the boss room');
});

test('enemies do not see him while the lightning lasts, moving or not', () => {
  const setup = charged();
  const { player, state } = setup;
  const enemy = Object.assign(state.spawner.createEnemy('elite', { x: player.x + 90, y: player.y }), { state: 'idle' });
  state.enemies = [enemy];
  wait(setup, 1);
  assert.equal(enemy.state, 'idle', 'standing next to it');
  steer(setup);
  wait(setup, 0.3);
  assert.equal(enemy.state, 'idle', 'running past it');
  steer(setup, false);
  Object.assign(enemy, { x: player.x + 90, y: player.y, home: { x: player.x + 90, y: player.y } });
  while (player.liveWire.active) {
    assert.ok(['idle', 'returning'].includes(enemy.state));
    wait(setup, TICK);
  }
  assert.equal(WIRE.fade.lasts, 1);
  wait(setup, 0.9);
  assert.ok(['idle', 'returning'].includes(enemy.state), 'he stays unseen for a second');
  wait(setup, 0.2);
  assert.ok(!['idle', 'returning'].includes(enemy.state), 'then it sees him again');
});

test('bosses and enemies that come for him still find him', () => {
  const { player } = charged();
  assert.equal(player.hidesFrom({ hunts: false, fearless: false, provoked: true }), true);
  assert.equal(player.hidesFrom({ hunts: true, fearless: false }), false);
  assert.equal(player.hidesFrom({ hunts: false, fearless: true }), false);
  assert.equal(arena(STEPS.shadowbound).player.hidesFrom({ hunts: false, fearless: false }), false, 'only while the lightning lasts');
});

test('no safe second after a hit, and a hit ends the safe second', () => {
  const plain = { hunts: false, fearless: false };
  const setup = charged();
  wait(setup, 0.2);
  setup.player.noteCombat(setup.game.clock);
  wait(setup, TICK * 2);
  assert.equal(setup.player.hidesFrom(plain), false);
  const later = charged();
  while (later.player.liveWire.active) wait(later, TICK);
  assert.equal(later.player.hidesFrom(plain), true);
  wait(later, 0.2);
  later.player.noteCombat(later.game.clock);
  wait(later, TICK * 2);
  assert.equal(later.player.hidesFrom(plain), false);
});

test('he runs through enemies, but not after the safe second', () => {
  const setup = charged();
  const { player, state } = setup;
  const enemy = foe(setup, 120);
  enemy.state = 'idle';
  const from = { x: enemy.x, y: enemy.y };
  steer(setup);
  const line = player.y;
  wait(setup, 0.4);
  steer(setup, false);
  assert.ok(player.x > enemy.x + 60);
  assert.ok(near(player.y, line, 1e-6));
  assert.deepEqual({ x: enemy.x, y: enemy.y }, from, 'nobody is pushed');
  const gap = () => Math.hypot(player.x - enemy.x, player.y - enemy.y);
  Object.assign(player, { x: enemy.x + 5, y: enemy.y });
  while (player.liveWire.active) wait(setup, TICK);
  wait(setup, 0.5);
  assert.ok(gap() < 10);
  wait(setup, 0.6);
  assert.ok(gap() >= player.radius + enemy.radius - 0.01);
  assert.equal(state.enemies.length, 1);
});

test('the camera shows more during the lightning and comes back after it', () => {
  const setup = arena(STEPS.shadowbound);
  const { state, player, game } = setup;
  wait(setup, 1);
  const width = () => {
    state.camera.punchAge = Infinity;
    state.camera.updateFeel(0);
    const { left, right } = state.camera.visibleBounds();
    return right - left;
  };
  const rest = width();
  player.liveWire.call(game.clock, state);
  wait(setup, 1.5);
  assert.ok(width() > rest * 1.25, `${width() / rest}`);
  wait(setup, 3);
  assert.ok(near(width(), rest, 6));
});

test('a hit, a charge or a stun ends it', () => {
  const ends = {
    hit: ({ player, game }) => player.noteCombat(game.clock),
    charge: ({ game, player }) => {
      game.input.mouse.buttons.add('Mouse0');
      player.heavy.beginCharge(game.clock);
    },
    stun: ({ game, player }) => player.applyStagger(game.clock, 1),
  };
  for (const [name, end] of Object.entries(ends)) {
    const setup = charged();
    wait(setup, 0.2);
    end(setup);
    wait(setup, TICK * 2);
    assert.equal(setup.player.liveWire.active, false, name);
    assert.equal(setup.player.dashCharges, 0, name);
  }
});

test('the ultimate ends the lightning before its scene begins', () => {
  const setup = arena(STEPS.umbra);
  foe(setup, 200).state = 'idle';
  const { game, player, state } = setup;
  player.liveWire.call(game.clock, state);
  wait(setup, 0.3);
  const names = heard(setup);
  Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
  wait(setup, TICK * 2);
  assert.ok(state.ultimateScene, 'the scene plays');
  assert.equal(player.liveWire.active, false);
  assert.equal(names.filter((name) => name === WIRE.end.sound).length, 1);
});

test('nothing crackles while the game clock stands still', () => {
  const setup = charged();
  const { game, player, state } = setup;
  wait(setup, 1);
  const names = heard(setup);
  for (let count = 0; count < 120; count++) player.liveWire.live(TICK, game.clock, state);
  assert.deepEqual(names, []);
});

test('the bolt comes down on him, once, with the call and a short stop', () => {
  const setup = arena(STEPS.shadowbound);
  wait(setup, 1);
  const bolts = added(setup, SkyStrike);
  const names = heard(setup);
  holdDash(setup);
  wait(setup, 1.2);
  const { player, state } = setup;
  assert.equal(bolts.length, 1);
  assert.ok(bolts[0].top.y < state.camera.visibleBounds().top, 'from above the screen');
  assert.ok(Math.hypot(bolts[0].x - player.x, bolts[0].y - player.y) < 40);
  assert.equal(names.filter((name) => name === WIRE.call.sound).length, 1);
  assert.ok(DAGGER_SOUNDS[WIRE.call.sound]);
});

test('a building buzz, a crackling aura and an end can be heard', () => {
  const setup = arena(STEPS.shadowbound);
  wait(setup, 1);
  const { player, game } = setup;
  const names = heard(setup);
  holdDash(setup);
  wait(setup, 0.1);
  assert.equal(player.heldSound(game.clock), null, 'a tap stays quiet');
  wait(setup, 0.1);
  const early = player.heldSound(game.clock);
  wait(setup, 0.2);
  const late = player.heldSound(game.clock);
  assert.deepEqual([early.name, late.name], [WIRE.gather.name, WIRE.gather.name]);
  assert.ok(late.level > early.level);
  wait(setup, 0.3);
  assert.equal(player.heldSound(game.clock).name, WIRE.aura.name);
  for (const { name } of [WIRE.gather, WIRE.aura]) assert.ok(DAGGER_LOOPS[name], name);
  wait(setup, 3);
  assert.ok(names.filter((name) => name === WIRE.crackle.sound).length >= 5);
  assert.equal(names.filter((name) => name === WIRE.end.sound).length, 1);
  assert.equal(player.heldSound(game.clock), null);
  for (const name of [WIRE.end.sound, WIRE.crackle.sound, NEVER.sound]) assert.ok(DAGGER_SOUNDS[name], name);
});

test('the aura covers the body, and running leaves a trail from both hands and the body', () => {
  const setup = charged();
  const { player, game } = setup;
  const { aura, trail } = player.liveWire;
  wait(setup, 0.2);
  assert.equal(aura.shown, 1);
  assert.equal(trail.length, 0, 'none while standing');
  steer(setup);
  wait(setup, 0.6);
  assert.deepEqual(trail.strands.map(({ from }) => from), ['body', 'right', 'left']);
  assert.ok(trail.length > 200, `${trail.length}`);
  assert.ok(trail.ghosts.length > 0);
  player.render(recorder(), game.clock);
  steer(setup, false);
  wait(setup, 3.5);
  assert.equal(aura.shown, 0);
  assert.equal(trail.length, 0);
  assert.equal(trail.ghosts.length, 0);
});

test('starting to run cracks the air once, stopping lets the wind catch up, and standing blurs nothing', () => {
  const setup = charged();
  const { player, state } = setup;
  const { speed } = player.liveWire;
  const rings = added(setup, SonicRing);
  const names = heard(setup);
  wait(setup, 0.2);
  assert.equal(speed.amount, 0);
  assert.equal(names.includes(WIRE.run.launch.sound), false);
  steer(setup);
  wait(setup, 0.6);
  assert.ok(speed.amount > 0.95, `${speed.amount}`);
  assert.equal(rings.length, 1);
  assert.equal(names.filter((name) => name === WIRE.run.launch.sound).length, 1);
  const ahead = player.viewPoint.x - player.x;
  assert.ok(ahead > DAGGER_WIRE_ART.speed.lead - 30 && ahead < DAGGER_WIRE_ART.speed.lead + 10, `the camera looks ahead, ${ahead}`);
  assert.ok(state.effects.gusts.length > 0, 'the grass bends');
  steer(setup, false);
  wait(setup, 0.1);
  assert.equal(names.filter((name) => name === WIRE.run.stop.sound).length, 1);
  wait(setup, 0.6);
  assert.equal(speed.amount, 0);
  assert.ok(Math.abs(player.viewPoint.x - player.x) < 1, 'the camera comes back');
  for (const { sound: name } of Object.values(WIRE.run)) assert.ok(DAGGER_SOUNDS[name], name);
});

test('a normal walk never blurs the world', () => {
  const setup = arena(STEPS.shadowbound);
  steer(setup);
  wait(setup, 1);
  assert.equal(setup.player.liveWire.speed.amount, 0);
});

test('with Reduced Flashes the aura holds its shape, and nothing blinks', () => {
  const bright = charged();
  wait(bright, 0.3);
  const { strength } = bright.player.liveWire.aura;
  const struck = (calmer) => {
    const setup = arena(STEPS.shadowbound);
    Comfort.reduceFlashes = calmer;
    setup.player.liveWire.call(setup.game.clock, setup.state);
    return setup.player.liveWire.aura.ink;
  };
  assert.ok(struck(false), 'a dark figure in the light of the bolt');
  assert.equal(struck(true), null);
  const setup = charged(STEPS.shadowbound, { calm: true });
  wait(setup, 0.3);
  const { aura } = setup.player.liveWire;
  assert.ok(aura.strength < strength);
  const { seed } = aura;
  wait(setup, 1);
  assert.equal(aura.seed, seed);
  setup.player.render(recorder(), setup.game.clock);
});

test('the dash button fills while he holds it and empties while the lightning lasts', () => {
  const setup = arena(STEPS.shadowbound);
  wait(setup, 1);
  const { player, game, state } = setup;
  const shown = () => state.skillCluster.states(player, game.clock).dash.charge;
  assert.equal(shown(), null);
  holdDash(setup);
  wait(setup, 0.25);
  const half = shown().fraction;
  assert.ok(half > 0.3 && half < 0.7, `${half}`);
  wait(setup, 0.3);
  const full = shown().fraction;
  wait(setup, 1.5);
  assert.ok(full > 0.9 && shown().fraction < 0.6);
});

const struck = ({ game, state, player }, enemy, attackType = 'normal') => CombatSystem.resolveHit(enemy, player, { attackType, clock: game.clock, world: state }).outcome;

const moving = (cuts, tier) => {
  const setup = arena(STEPS.shadowbound, { shadows: false });
  const enemy = foe(setup, 60);
  if (tier) enemy.tierId = tier;
  clicks(setup, cuts);
  return { ...setup, enemy };
};

test('from the second cut on, white attacks miss him', () => {
  const first = moving(1);
  assert.equal(struck(first, first.enemy), 'hit');
  const second = moving(2);
  const names = heard(second);
  const { hp } = second.player;
  assert.equal(struck(second, second.enemy), 'avoided');
  assert.equal(second.player.hp, hp);
  assert.ok(names.includes(NEVER.sound));
  assert.equal(second.player.feedback.text, 'Miss!');
  assert.equal(second.player.counters.dodges.normal, 0, 'not a dodge of his own');
  assert.equal(struck(second, second.enemy), 'avoided', 'again and again');
});

test('red, gold and blue still land, and it ends soon after the last cut', () => {
  for (const type of ['red', 'gold', 'blue']) assert.equal(struck(...((setup) => [setup, setup.enemy, type])(moving(2))), 'hit', type);
  const setup = moving(2);
  wait(setup, NEVER.lasts + 0.1);
  assert.equal(struck(setup, setup.enemy), 'hit');
});

test('cutting the air confuses nobody', () => {
  const setup = arena(STEPS.shadowbound);
  clicks(setup, 3);
  const enemy = foe(setup, 60);
  assert.equal(struck(setup, enemy), 'hit');
});

test('a boss falls for it once, then not again for a while', () => {
  const setup = moving(2, 'boss');
  assert.equal(struck(setup, setup.enemy), 'avoided');
  clicks(setup, 1);
  assert.equal(struck(setup, setup.enemy), 'hit');
  wait(setup, NEVER.bossRest);
  setup.player.neverThere.seen(setup.game.clock);
  assert.equal(struck(setup, setup.enemy), 'avoided');
});

test('it comes at level 20', () => {
  assert.equal(arena([]).player.neverThere, null);
  assert.ok(arena(STEPS.umbra).player.neverThere);
});
