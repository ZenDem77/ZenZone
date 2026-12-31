import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { apexVisit } from './helpers/moonglass.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { FrameRate } from '../systems/FrameRate.js';
import { TouchMode } from '../systems/TouchMode.js';
import { SkillCluster } from '../ui/SkillCluster.js';

const TICK = 1 / 60;
afterEach(() => {
  TouchMode.on = false;
  Object.assign(window, { innerWidth: 1280, innerHeight: 720 });
});

const arena = (classId = 'ranged', path = []) => {
  const game = newRun(classId);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  Object.assign(state.map, { blocksCircle: () => false, blocksEntity: () => false, resolveCircle() {} });
  const { player } = state;
  player.levelCap = 100;
  player.level = 80;
  if (path.length) player.setPath(path, 0);
  const { touch } = game.input;
  const foe = (x, y = 0) => {
    const enemy = state.spawner.createEnemy('elite', { x: player.x + x, y: player.y + y });
    Object.assign(enemy, { maxHp: 1e12, hp: 1e12, state: 'chasing', recoil() {}, applyKnockback() {}, update() {} });
    state.enemies.push(enemy);
    return enemy;
  };
  TouchMode.on = true;
  const spot = (slot) => SkillCluster.place(slot);
  return { game, state, player, touch, foe, spot };
};
const near = (angle, wanted) => Math.abs(Math.atan2(Math.sin(angle - wanted), Math.cos(angle - wanted))) < 0.12;

test('the stick starts where the left thumb lands and walks in any direction', () => {
  const { game, player, touch } = arena();
  const from = { x: player.x, y: player.y };
  touch.start(1, { x: 220, y: 500 });
  touch.move(1, { x: 220 + 60, y: 500 + 30 });
  run(game, 0.5);
  const angle = Math.atan2(player.y - from.y, player.x - from.x);
  assert.ok(near(angle, Math.atan2(30, 60)), `${angle}`);
  const there = { x: player.x, y: player.y };
  touch.end(1);
  run(game, 0.3);
  assert.deepEqual({ x: player.x, y: player.y }, there);
});

test('the stick answers as the movement keys for everything that reads keys', () => {
  const { game, touch } = arena();
  touch.start(1, { x: 220, y: 500 });
  touch.move(1, { x: 290, y: 500 });
  assert.equal(game.input.isDown('KeyD'), true);
  assert.equal(game.input.isDown('KeyW'), false);
  touch.move(1, { x: 290, y: 430 });
  assert.equal(game.input.isDown('KeyD') && game.input.isDown('KeyW'), true);
});

for (const { id } of CLASSES) {
  test(`a tap on attack hits the enemy beside the ${id}, with no cursor`, () => {
    const { game, player, touch, foe, spot } = arena(id);
    const enemy = foe(-70);
    run(game, 0.1);
    touch.start(1, spot('attack'));
    run(game, TICK * 3);
    touch.end(1);
    run(game, 1.2);
    assert.ok(enemy.hp < enemy.maxHp);
    assert.equal(player.heavy.holding, false);
  });

  test(`holding attack charges the heavy of the ${id} and letting go releases it at the target`, () => {
    const { game, player, touch, foe, spot } = arena(id);
    foe(-110);
    run(game, 0.1);
    touch.start(1, spot('attack'));
    run(game, 0.5);
    assert.equal(player.heavy.charging, true);
    assert.ok(near(player.aimAngle, Math.PI), `${player.aimAngle}`);
    touch.end(1);
    run(game, TICK * 3);
    assert.equal(player.heavy.charging, false);
    assert.ok(player.heavyRelease);
    assert.ok(near(player.heavyRelease.angle, Math.PI));
  });

  test(`dragging the attack button aims the heavy of the ${id} by hand`, () => {
    const { game, player, touch, foe, spot } = arena(id);
    foe(-110);
    const { x, y } = spot('attack');
    run(game, 0.1);
    touch.start(1, { x, y });
    run(game, 0.4);
    touch.move(1, { x, y: y - 80 });
    run(game, 0.2);
    touch.end(1);
    run(game, TICK * 3);
    assert.ok(near(player.heavyRelease.angle, -Math.PI / 2), `${player.heavyRelease.angle}`);
  });
}

test('a finger can do everything the dagger class can do in a fight', () => {
  const { game, state, player, touch, foe, spot } = arena('dagger', ['shadowbound']);
  const enemy = foe(-90);
  run(game, 0.1);
  const tap = (slot, after) => {
    touch.start(1, spot(slot));
    run(game, TICK * 2);
    touch.end(1);
    run(game, after);
  };
  const dealt = (action) => {
    const before = enemy.hp;
    action();
    return before - enemy.hp;
  };
  for (let click = 0; click < 4; click++) assert.ok(dealt(() => tap('attack', 0.4)) > 0, `tap ${click + 1}`);
  for (const [links, hold] of [[1, 0.6], [2, 0.8], [3, 1]]) {
    player.current.set(links / 3);
    run(game, 0.5);
    const hit = dealt(() => {
      touch.start(1, spot('attack'));
      run(game, hold);
      assert.equal(player.heavy.phase(game.clock), links);
      touch.end(1);
      run(game, 1);
    });
    assert.ok(hit > 0, `level ${links}`);
    assert.ok(player.current.share < links / 3, 'the links are spent');
  }
  tap('defend', TICK);
  assert.equal(player.tryDefend(enemy, game.clock, state), true);
  run(game, 0.5);
  assert.ok(dealt(() => { tap('attack', 0.45); tap('attack', 0.6); }) > 0);
  assert.ok(Math.hypot(player.x - enemy.x, player.y - enemy.y) < 80, 'Backstab ends at the enemy');
  tap('dash', TICK);
  assert.equal(player.isDashing(game.clock), true);
});

test('a finger can press E twice, and the second press is never read as aiming', () => {
  const { game, state, player, touch, foe, spot } = arena('dagger', ['shadowbound', 'stormbound']);
  const enemy = foe(-160);
  run(game, 0.1);
  const { x, y } = spot('skill');
  touch.start(1, { x, y });
  run(game, TICK * 2);
  touch.end(1);
  run(game, 0.8);
  assert.ok(player.isShackled(enemy), 'the first press throws the chain');
  const before = enemy.hp;
  const angle = player.aimAngle;
  touch.start(1, { x, y });
  touch.move(1, { x: x - 6, y: y + 6 });
  run(game, TICK * 2);
  assert.ok(!player.isShackled(enemy), 'the second press breaks it while the finger is still down');
  assert.ok(!player.skillAim?.skill, 'nothing is being aimed');
  run(game, 0.3);
  touch.end(1);
  run(game, 0.2);
  assert.ok(enemy.hp < before, 'and it hits');
  assert.ok(Number.isFinite(angle) && state.enemies.length === 1);
});

test('a finger can play all three rows and Last Link, and tapping an enemy changes the target', () => {
  const { game, player, touch, foe, spot, state } = arena('dagger', ['shadowbound', 'stormbound', 'umbra']);
  const enemy = foe(-160);
  const other = foe(-60, -150);
  run(game, 0.1);
  const tap = (slot, after = 0.24) => {
    const { clock } = game;
    touch.start(1, spot(slot));
    run(game, TICK * 2);
    touch.end(1);
    while (game.clock < clock + after - 1e-9) run(game, TICK);
  };
  player.ultimate.charge = 1;
  tap('ultimate');
  for (let left = 300; state.ultimateScene && left > 0; left--) run(game, TICK);
  assert.ok(player.domain, 'the ultimate opens it');
  const { target } = player.lock;
  const second = target === enemy ? other : enemy;
  touch.start(3, state.camera.worldToScreen(second));
  run(game, TICK * 2);
  touch.end(3);
  run(game, TICK * 2);
  assert.ok(player.lock.target === second, 'tapping an enemy marks it');
  const from = { x: player.x, y: player.y };
  touch.start(1, spot('attack'));
  run(game, 1);
  assert.equal(player.heavy.charging, false, 'holding the button does not charge');
  touch.end(1);
  run(game, 0.3);
  assert.ok(Math.hypot(player.x - from.x, player.y - from.y) > 100, 'one tap dashes through the enemy');
  player.cuts.row.reset();
  const before = second.hp;
  for (const row of ['LLLE', 'LELE', 'EELL']) for (const key of row) tap(key === 'L' ? 'attack' : 'skill');
  assert.equal(player.cuts.row.finished, 3);
  assert.ok(second.hp < before);
  assert.ok(player.current.full);
  const left = second.hp;
  tap('ultimate');
  for (let wait = 600; state.ultimateScene && wait > 0; wait--) run(game, TICK);
  assert.equal(player.domain, null, 'Last Link closes it');
  assert.ok(second.hp < left);
});

test('a tap shorter than one update still counts as a press', () => {
  const { game, player, touch, foe, spot } = arena('melee');
  const enemy = foe(-70);
  run(game, 0.1);
  touch.start(1, spot('attack'));
  touch.end(1);
  run(game, 1);
  assert.ok(enemy.hp < enemy.maxHp);
  assert.equal(player.heavy.holding, false);
});

test('dash and heal answer to their buttons while the other thumb walks', () => {
  const { game, player, touch, spot } = arena();
  player.hp = player.maxHp / 2;
  touch.start(1, { x: 220, y: 500 });
  touch.move(1, { x: 290, y: 500 });
  run(game, 0.1);
  touch.start(2, spot('dash'));
  run(game, TICK);
  assert.equal(player.isDashing(game.clock), true);
  assert.ok(player.dashDirection.x > 0.9);
  touch.end(2);
  touch.start(3, spot('heal'));
  run(game, 0.2);
  assert.ok(player.hp > player.maxHp / 2);
});

test('a skill tapped aims by itself, dragged goes where the finger points', () => {
  const { game, player, touch, foe, spot } = arena('ranged', ['marksman', 'deadeye']);
  const enemy = foe(200);
  run(game, 0.1);
  const { x, y } = spot('skill');
  touch.start(1, { x, y });
  run(game, 0.4);
  assert.equal(player.skillAim.byHand, false);
  touch.end(1);
  run(game, 0.6);
  assert.ok(Math.hypot(player.pathSkill.zone.x - enemy.x, player.pathSkill.zone.y - enemy.y) < 20);
  player.pathSkill.reset();
  player.pathSkill.readyAt = -Infinity;
  run(game, 1);
  touch.start(2, { x, y });
  run(game, 0.1);
  touch.move(2, { x, y: y - TOUCH.drag.radius / 2 });
  run(game, 0.1);
  assert.equal(player.skillAim.byHand, true);
  touch.end(2);
  run(game, 0.6);
  const { zone, settings } = player.pathSkill;
  assert.ok(Math.abs(zone.y - (player.y - settings.castRange / 2)) < 12, `${zone.y - player.y}`);
});

test('dragging back to the middle of the button aims by itself again', () => {
  const { game, player, touch, foe, spot } = arena('ranged', ['marksman', 'deadeye']);
  const enemy = foe(200);
  run(game, 0.1);
  const { x, y } = spot('skill');
  touch.start(1, { x, y });
  touch.move(1, { x, y: y - 80 });
  run(game, 0.2);
  touch.move(1, { x, y: y - 5 });
  run(game, 0.1);
  touch.end(1);
  run(game, 0.6);
  assert.ok(Math.hypot(player.pathSkill.zone.x - enemy.x, player.pathSkill.zone.y - enemy.y) < 20);
});

test('the skip corner skips a scene and a tap in a fight never does', () => {
  const { game, touch } = arena();
  touch.start(1, { x: 1240, y: 700 });
  assert.equal(game.input.wasPressed('Enter'), null);
  touch.clear();
  game.input.pressed.length = 0;
  touch.layout = () => ({ mode: 'scene', buttons: [], taps: [] });
  touch.start(2, { x: 1240, y: 700 });
  assert.ok(game.input.wasPressed('Enter'));
});

test('tapping an enemy makes it the target, and never swings', () => {
  const { game, state, player, touch, foe } = arena('melee');
  const [first, second] = [foe(80), foe(-160, -90)];
  run(game, 0.1);
  assert.equal(player.lock.target, first);
  const screen = state.camera.worldToScreen(second);
  touch.start(1, screen);
  touch.end(1);
  run(game, 0.5);
  assert.equal(player.lock.target, second);
  assert.equal(first.hp, first.maxHp);
});

test('the pause button pauses, and a tap on Resume goes on', () => {
  const { game, state, touch } = arena();
  run(game, TICK);
  touch.start(1, state.pauseButton.spot);
  touch.end(1);
  run(game, TICK * 2);
  assert.equal(state.paused, true);
  const { x, y, width, height } = state.pauseMenu.button('resume');
  touch.start(2, { x: x + width / 2, y: y + height / 2 });
  touch.end(2);
  run(game, TICK * 2);
  assert.equal(state.paused, false);
});

test('the character screen and the Journal open with a tap on their buttons', () => {
  [['characterButton', 'characterScreen'], ['journalButton', 'journal']].forEach(([button, screen]) => {
    const { game, state, touch } = arena();
    run(game, TICK);
    const { x, y, width } = state[button];
    touch.start(1, { x: x + width / 2, y: y + width / 2 });
    touch.end(1);
    run(game, TICK * 2);
    assert.equal(state.shownBook, state[screen]);
  });
});

test('a finger held through a pause does not leave a skill or the attack pressed', () => {
  const { game, state, touch, spot } = arena();
  touch.start(1, spot('attack'));
  touch.start(2, spot('skill') && spot('defend'));
  run(game, TICK * 2);
  state.pause();
  game.input.suppressHeld();
  assert.equal(game.input.isDown(TOUCH.attack) || game.input.isDown('Space'), false);
  touch.end(1);
  touch.end(2);
  run(game, TICK);
  assert.equal(game.input.isDown(TOUCH.attack), false);
});

test('buttons keep apart, stay on screen and are big enough on a small phone', () => {
  const { state, player } = arena('mage', []);
  const buttons = state.touchButtons();
  const phone = 360 / CONFIG.canvas.height;
  for (const one of buttons) {
    assert.ok(one.x + one.radius <= CONFIG.canvas.width && one.y + one.radius <= CONFIG.canvas.height, one.slot);
    assert.ok((one.radius + TOUCH.slop) * 2 * phone >= 44, `${one.slot} is too small`);
    for (const other of buttons) if (other !== one) assert.ok(Math.hypot(one.x - other.x, one.y - other.y) >= one.radius + other.radius, `${one.slot} touches ${other.slot}`);
  }
  assert.ok(player);
});

test('an upright phone stops the game until it is turned', () => {
  const { game, state } = arena();
  Object.assign(window, { innerWidth: 360, innerHeight: 800 });
  run(game, TICK * 2);
  const { clock } = game;
  assert.equal(state.paused, true);
  run(game, 0.5);
  assert.equal(game.clock, clock);
  game.render();
  Object.assign(window, { innerWidth: 800, innerHeight: 360 });
  run(game, TICK * 2);
  assert.equal(game.turned, false);
});

test('moving a mouse gives the mouse controls back', () => {
  const { game, state, player } = arena();
  run(game, TICK * 2);
  assert.ok(player.hand);
  game.input.updateMouse({ clientX: 900, clientY: 300 });
  run(game, TICK * 2);
  assert.equal(player.hand, null);
  assert.equal(state.journalButton.width, CONFIG.hud.topButtons.size);
});

test('the stick stays where the thumb landed, however far it is dragged', () => {
  const { player, touch, game } = arena();
  touch.start(1, { x: 220, y: 500 });
  touch.move(1, { x: 520, y: 500 });
  assert.deepEqual(touch.stickTouch.origin, { x: 220, y: 500 });
  const from = player.x;
  run(game, 0.3);
  assert.ok(player.x > from);
  touch.move(1, { x: 190, y: 500 });
  assert.ok(touch.stick.x < 0);
});

test('a touch the browser takes away is let go without trying to stop it', () => {
  const { game, touch, player } = arena();
  const listeners = {};
  const body = { addEventListener: (name, listener) => { listeners[name] = listener; } };
  const canvas = { ownerDocument: { body }, addEventListener: body.addEventListener };
  touch.bind(canvas);
  touch.input.pointOf = (x, y) => ({ x, y });
  const send = (name, x, cancelable) => {
    const event = { target: canvas, cancelable, stopped: false, changedTouches: [{ identifier: 1, clientX: x, clientY: 500 }], preventDefault: () => { event.stopped = true; } };
    listeners[name](event);
    return event;
  };
  assert.equal(send('touchstart', 220, true).stopped, true);
  send('touchmove', 290, true);
  run(game, 0.2);
  assert.equal(send('touchcancel', 290, false).stopped, false);
  const { x } = player;
  run(game, 0.2);
  assert.equal(player.x, x);
});

test('the hand button looks into the Moonglass, and only stands there at the pool', () => {
  const { game, state, player, place } = apexVisit();
  TouchMode.on = true;
  run(game, 0.05);
  assert.equal(Boolean(state.touchAction), false);
  Object.assign(player, place.edge);
  run(game, 0.05);
  assert.equal(Boolean(state.touchAction), true);
  const hand = state.touchButtons().find(({ slot }) => slot === 'action');
  game.input.touch.start(1, { x: hand.x, y: hand.y });
  run(game, 0.05);
  game.input.touch.end(1);
  run(game, 0.05);
  assert.equal(state.bossListOpen, true);
});

test('a thumb held on the dash button calls the Assassin’s lightning', () => {
  const { game, player, touch, spot } = arena('dagger', ['shadowbound']);
  run(game, 1);
  touch.start(1, { x: 220, y: 500 });
  touch.move(1, { x: 290, y: 500 });
  touch.start(2, spot('dash'));
  run(game, 0.65);
  assert.equal(player.liveWire.active, true);
  touch.end(2);
  run(game, 0.5);
  assert.equal(player.liveWire.active, true, 'it lasts with the thumb away');
  assert.ok(player.moveSpeed(game.clock) > 900);
});

test('fingers can pick every frame rate and turn the FPS panel on', () => {
  const { game, state, touch } = arena();
  run(game, 0.1);
  state.pause();
  const { settingsPanel: panel } = state.pauseMenu;
  const tap = ({ x, y, width, height }) => {
    assert.ok(width >= 64 && height >= 48, `finger-sized: ${width}x${height}`);
    touch.start(1, { x: x + width / 2, y: y + height / 2 });
    run(game, 0.05);
    touch.end(1);
    run(game, 0.05);
    game.render();
  };
  panel.open('graphics');
  game.render();
  try {
    for (const { value } of panel.controls.frameRate.options.toReversed()) {
      tap(panel.controls.frameRate.parts.find((part) => part.value === value));
      assert.equal(FrameRate.mode, value);
    }
    const before = panel.desk.get('frameReadout');
    panel.open('game');
    game.render();
    const { x, y, width, height } = panel.rowRect(panel.rows.indexOf('frameReadout'));
    tap({ x: x + width - 90, y: y + 15, width: 80, height: height - 30 });
    assert.equal(panel.desk.get('frameReadout'), !before);
    panel.desk.set('frameReadout', before);
  } finally {
    FrameRate.choose('auto');
  }
});
