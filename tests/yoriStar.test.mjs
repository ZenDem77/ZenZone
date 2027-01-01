import test from 'node:test';
import assert from 'node:assert/strict';
import { frames, stand } from './helpers/pash.mjs';
import { yoriFight } from './helpers/yori.mjs';
import { fullPath } from './helpers/moonglass.mjs';
import { newRun } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { YORI } from '../data/yori/fight.js';
import { YORI_STAR } from '../data/yori/ultimate.js';
import { StarAnswer } from '../cinematics/yori/StarAnswer.js';
import { StarCut } from '../cinematics/yori/StarCut.js';
import { StarGather } from '../cinematics/yori/StarGather.js';
import { Comfort } from '../systems/Comfort.js';
import { StarStage } from '../tools/yori/StarStage.js';
import { YoriPage } from '../tools/yori/YoriPage.js';

const STEP = 1 / 60;
const open = ({ at = [0, 220], second = false, ...options } = {}) => {
  const fight = yoriFight(options);
  const { boss, state, player, game } = fight;
  stand(fight, 200);
  const { center } = state.map;
  Object.assign(player, { x: center.x + at[0], y: center.y + at[1], guardUntil: Infinity });
  if (second) Object.assign(boss, { phase: 2, starsDone: 1, cracked: true });
  boss.hp = boss.maxHp * (second ? 0.25 : 0.75);
  for (let index = 0; index < 60 && !state.ultimateScene; index++) game.update();
  assert.ok(state.ultimateScene instanceof StarGather);
  return { ...fight, scene: state.ultimateScene };
};
const play = (fight, each = () => {}) => {
  const { game, state } = fight;
  const scene = state.ultimateScene;
  let time = 0;
  while (state.ultimateScene === scene && time < 8) {
    game.update();
    time += STEP;
    each(scene);
  }
  return time;
};
const meet = (fight, ending) => {
  const { game, state, player } = fight;
  if (state.ultimateScene) play(fight);
  player.guardUntil = ending === 'dodge' ? Infinity : -Infinity;
  for (let index = 0; index < 150 && !state.ultimateScene; index++) {
    if (ending === 'answer' && !player.defend && state.goldHitIn(player) < 0.15) game.input.pressed.push({ code: 'Space', time: game.clock });
    game.update();
  }
  return state.ultimateScene;
};

const throwAt = (fight, ending, second) => {
  const { boss, state, player, game } = fight;
  const { center } = state.map;
  for (let index = 0; index < 900 && (boss.collapsed || boss.state === 'busy'); index++) game.update();
  Object.assign(player, { x: center.x, y: center.y + 220, hp: player.maxHp, guardUntil: Infinity });
  boss.hp = boss.maxHp * (second ? 0.25 : 0.75);
  for (let index = 0; index < 120 && !state.ultimateScene; index++) game.update();
  assert.ok(state.ultimateScene instanceof StarGather);
  if (meet(fight, ending)) play(fight);
  player.guardUntil = Infinity;
};

test('the scene takes 5s while the clock of the fight stands still', () => {
  const fight = open();
  const { game, state, boss, player } = fight;
  const read = () => [game.clock, state.time, player.nextAttackAt].join();
  const before = read();
  const { time } = boss;
  assert.ok(Math.abs(play(fight, (scene) => { if (!scene.finished) assert.equal(read(), before); }) - 5) < 0.08);
  assert.ok(boss.time - time < 0.05);
  assert.equal(boss.star.stage, 'flying');
});

test('at the widest moment the star is enormous and everybody is tiny, wherever the player stands', () => {
  for (const at of [[0, 220], [0, 600], [0, -600], [-600, 0], [590, 60], [-420, -380]]) {
    const fight = open({ at });
    const { state: { camera }, boss, player } = fight;
    play(fight, (scene) => {
      if (Math.abs(scene.time - YORI_STAR.gather.beats.full) > STEP * 0.6) return;
      const { star } = scene;
      assert.ok(star.radius * 2 * camera.baseZoom > camera.viewWidth * 0.58, `${at} wide ${star.radius * 2 * camera.baseZoom}`);
      assert.ok((player.radius * 2 * camera.baseZoom) / camera.viewHeight < 0.04, `${at} tiny`);
      const { left, right, top, bottom } = { left: scene.shown.x - camera.viewWidth / 2 / camera.baseZoom, right: scene.shown.x + camera.viewWidth / 2 / camera.baseZoom, top: scene.shown.y - camera.viewHeight / 2 / camera.baseZoom, bottom: scene.shown.y + camera.viewHeight / 2 / camera.baseZoom };
      const bar = YORI_STAR.bars.height / camera.baseZoom;
      for (const { x, y, radius } of [player, boss]) assert.ok(x > left && x < right && y - radius > top + bar && y + radius < bottom - bar, `${at} in the picture`);
      assert.ok(Math.hypot(boss.x - player.x, boss.y - player.y) >= YORI_STAR.gather.spot.least - 1);
    });
  }
});

test('the star only ever grows until it is full, and the camera only pulls back', () => {
  const fight = open();
  const { grow, full } = YORI_STAR.gather.beats;
  let last = null;
  play(fight, ({ time, star, shown }) => {
    if (time < grow || time > full) return;
    if (last) assert.ok(star.radius >= last.radius - 1e-6 && shown.zoom <= last.zoom + 1e-6, `${time}`);
    last = { radius: star.radius, zoom: shown.zoom };
  });
});

test('nothing jumps when the star is thrown and the player takes over', () => {
  const fight = open();
  const { state, boss } = fight;
  const { scene } = fight;
  let before = null;
  play(fight, () => { if (!scene.finished) before = { x: scene.star.x, y: scene.star.y, ...scene.shown, size: scene.star.radius }; });
  state.updateRealtime(STEP);
  const { camera } = state;
  assert.ok(Math.abs(camera.baseZoom - before.zoom) < 0.02, `${camera.baseZoom} ${before.zoom}`);
  assert.ok(Math.abs(boss.star.radius - before.size) < 140, `${before.size}`);
  assert.equal(boss.star.radius, YORI.star.radius);
  assert.ok(boss.star.goldHitIn(fight.player) > 0.8);
});

test('the gold ring stays big enough to see from far away', () => {
  const fight = open();
  play(fight);
  const { state, boss } = fight;
  const sizes = [];
  frames(fight, 0.6);
  assert.ok(boss.star.flashing);
  const ctx = new Proxy({}, { get: (_, name) => (name === 'arc' ? (x, y, radius) => sizes.push(radius) : () => {}), set: () => true });
  boss.star.renderRing(ctx, 0.35);
  assert.ok(Math.max(...sizes) * 0.35 >= YORI_STAR.ring);
});

test('sent back it strikes him, breaks into four blades and stuns him for 12s', () => {
  const fight = open();
  const { boss, state, player } = fight;
  const { hp } = player;
  assert.ok(meet(fight, 'answer') instanceof StarAnswer);
  assert.ok(Math.abs(play(fight) - YORI_STAR.answer.beats.end) < 0.08);
  assert.ok(boss.collapsed);
  assert.equal(boss.collapseTime, 12);
  assert.equal(player.hp, hp);
  frames(fight, 0.2);
  assert.equal(state.ultimateScene, null);
  assert.equal(boss.star, null);
  assert.equal(boss.stowed, 0);
});

test('a hit throws the player over the floor, and his blades come home one by one', () => {
  const fight = open();
  const { boss, state, player } = fight;
  assert.ok(meet(fight, 'cut') instanceof StarCut);
  const from = { x: player.x, y: player.y };
  const counts = new Set();
  assert.ok(Math.abs(play(fight, () => { if (!boss.star) counts.add(boss.onBack); }) - YORI_STAR.cut.beats.end) < 0.08);
  frames(fight, 1, () => counts.add(boss.onBack));
  assert.deepEqual([...counts], [0, 1, 2, 3, 4]);
  assert.ok(Math.hypot(player.x - from.x, player.y - from.y) > 40);
  assert.ok(!state.map.blocksEntity(player));
  assert.notEqual(boss.state, 'busy');
  assert.ok(boss.brain.restUntil > boss.time);
});

test('dodged, it falls apart behind the player without a scene', () => {
  const fight = open();
  const { boss, player } = fight;
  const { hp } = player;
  assert.equal(meet(fight, 'dodge'), null);
  assert.equal(player.hp, hp);
  assert.equal(boss.star, null);
  assert.equal(boss.onBack, 4);
  assert.notEqual(boss.state, 'busy');
});

test('a hit that kills ends in the normal defeat', () => {
  const fight = open({ second: true });
  const { state, player } = fight;
  play(fight);
  Object.assign(player, { guardUntil: -Infinity, hp: 1 });
  frames(fight, 1.2);
  assert.ok(state.dying || state.result);
  assert.ok(!(state.ultimateScene instanceof StarCut));
});

test('sending back the last star can win the fight', () => {
  const fight = open({ second: true });
  const { state, boss } = fight;
  meet(fight, 'answer');
  boss.hp = 1;
  play(fight);
  assert.ok(!boss.alive);
  frames(fight, 0.1);
  assert.ok(state.ending);
  frames(fight, 2, () => state.render(state.game.ctx));
});

test('a new try or leaving in the middle of any scene leaves nothing behind', () => {
  for (const ending of [null, 'answer', 'cut']) {
    const fight = open();
    const { state, game } = fight;
    if (ending) meet(fight, ending);
    frames(fight, 0.3);
    state.endUltimate();
    state.fight({ intro: false });
    assert.equal(state.lens, null);
    assert.equal(state.foe.star, null);
    assert.equal(state.camera.baseZoom, state.camera.restZoom);
    frames(fight, 1, () => state.render(game.ctx));
    assert.equal(state.ultimateScene, null);
  }
});

test('after the flight the camera is back in the view of the fight', () => {
  const fight = open();
  const { state } = fight;
  meet(fight, 'dodge');
  frames(fight, 2);
  assert.equal(state.lens, null);
  assert.equal(state.camera.baseZoom, state.camera.restZoom);
});

test('every class can be drawn in every scene, with reduced flashes too', () => CLASSES.forEach((classDef, index) => {
  Comfort.reduceFlashes = index % 2 === 0;
  const fight = open({ classId: classDef.id, path: fullPath(classDef) });
  const { game, state } = fight;
  let drawn = 0;
  const draw = () => { if (drawn++ % 9 === 0) state.render(game.ctx); };
  play(fight, draw);
  const scene = meet(Object.assign(fight, { scene: null }), index % 2 ? 'answer' : 'cut');
  assert.ok(scene, classDef.id);
  play(fight, draw);
  Comfort.reduceFlashes = false;
}));

test('the test page plays every ending again and again', () => {
  const game = newRun('melee');
  const stage = new StarStage(game);
  game.states.Arena = stage;
  stage.meet('melee', YoriPage.pathOf('melee'));
  let landed = 0;
  stage.onLand = () => { landed++; };
  for (const [index, kind] of ['answer', 'cut', 'dodge', 'self', 'answer'].entries()) {
    stage.play({ kind, second: index % 2 === 1, high: index > 2 });
    const seen = new Set();
    for (let step = 0; step < 15 * 60 && landed === index; step++) {
      game.update();
      if (stage.ultimateScene) seen.add(stage.ultimateScene.constructor);
    }
    assert.equal(landed, index + 1, kind);
    assert.ok(seen.has(StarGather));
    assert.equal(seen.has(StarAnswer), kind === 'answer', kind);
    assert.equal(seen.has(StarCut), kind === 'cut' || kind === 'self', kind);
  }
});

test('a fourth broken blade never takes the giant star away: his stun waits until it is done', () => {
  for (const ending of ['answer', 'cut', 'dodge']) {
    const fight = open();
    const { boss, game, state, player } = fight;
    play(fight);
    player.guardUntil = ending === 'dodge' ? Infinity : -Infinity;
    for (let index = 0; index < 150 && !state.ultimateScene && boss.star; index++) {
      if (boss.star?.stage !== 'flying' || state.goldHitIn(player) < 0.03) for (let blade = 0; blade < 4; blade++) boss.gauge.add('blade', boss.time);
      if (ending === 'answer' && !player.defend && state.goldHitIn(player) < 0.15) game.input.pressed.push({ code: 'Space', time: game.clock });
      game.update();
    }
    if (ending !== 'dodge') assert.equal(state.ultimateScene?.kind, ending);
    for (let blade = 0; blade < 4; blade++) boss.gauge.add('blade', boss.time);
    if (state.ultimateScene) play(fight);
    for (let index = 0; index < 90 && !boss.collapsed; index++) game.update();
    assert.ok(boss.collapsed, ending);
    assert.ok(!boss.star && !state.projectiles.some(({ owner }) => owner === boss));
  }
});

for (const { id } of CLASSES) {
  test(`the ${id} earns the second star by sending both giant shurikens back`, () => {
    const fight = yoriFight({ classId: id });
    const { state } = fight;
    throwAt(fight, 'answer', false);
    assert.deepEqual([state.stars.status()[1], state.stars.count(1)], ['open', 1]);
    throwAt(fight, 'answer', true);
    assert.deepEqual([state.stars.status()[1], state.stars.count(1)], ['met', 2]);
    assert.deepEqual(state.stars.result(true), [true, true, true]);
    assert.deepEqual(state.stars.result(false), [false, false, false]);
  });
}

test('one giant shuriken that hits or is only dodged loses the second star', () => {
  for (const ending of ['cut', 'dodge']) {
    const fight = yoriFight();
    throwAt(fight, ending, false);
    frames(fight, 0.3);
    assert.equal(fight.state.stars.status()[1], 'failed', ending);
    throwAt(fight, 'answer', true);
    assert.equal(fight.state.stars.status()[1], 'failed', ending);
    assert.equal(fight.state.stars.facts.unanswered, 1, ending);
  }
});

test('all three stars of Yori give one Totem, once', () => {
  const fight = yoriFight();
  const { game, state, boss, player } = fight;
  const before = player.inventory.count('totem');
  throwAt(fight, 'answer', false);
  throwAt(fight, 'answer', true);
  Object.assign(boss, { hp: 0, alive: false });
  for (let index = 0; index < 900 && !state.result; index++) game.update();
  assert.deepEqual([state.result.allStars, state.result.reward], [true, 'given']);
  assert.equal(player.inventory.count('totem'), before + 1);
  assert.equal(game.run.arena.record('yori').rewarded, true);
});
