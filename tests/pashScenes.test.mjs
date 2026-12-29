import test from 'node:test';
import assert from 'node:assert/strict';
import { press } from './helpers/headless.mjs';
import { fullPath } from './helpers/moonglass.mjs';
import { frames, hitsOn, pashFight, stand } from './helpers/pash.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { PASH_SCENES } from '../data/pash/scenes.js';
import { OneFinger } from '../cinematics/pash/OneFinger.js';
import { PashRehearsal } from '../cinematics/pash/PashRehearsal.js';
import { ThroughMirror } from '../cinematics/pash/ThroughMirror.js';
import { Comfort } from '../systems/Comfort.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const STEP = 1 / 60;
const KINDS = [[1, OneFinger], [2, ThroughMirror]];
const open = ({ phase = 1, distance = 260, turn = Math.PI / 2, from, seen = false, prepare, ...options } = {}) => {
  const fight = pashFight(options);
  const { boss, state, player } = fight;
  if (phase === 2) Object.assign(boss, { phase: 2, robed: false });
  stand(fight, distance, turn, from);
  if (seen) ['oneFinger', 'throughMirror'].forEach((kind) => boss.scenesSeen.add(kind));
  prepare?.(fight);
  state.look = state.wantedLook();
  state.camera.follow(state.cameraTarget(), state.map, CONFIG.mapVisuals.cameraEdgeMargin);
  player.hp = player.maxHp;
  state.updateRealtime(STEP);
  state.startBreath(boss);
  return { ...fight, scene: state.ultimateScene };
};
const play = (fight, each = () => {}) => {
  let time = 0;
  while (fight.state.ultimateScene && time < 6) {
    fight.game.update();
    time += STEP;
    each(fight.scene.time);
  }
  return time;
};
const shown = ({ state: { camera } }) => ({ x: camera.viewX + camera.viewWidth / 2, y: camera.viewY + camera.viewHeight / 2, zoom: camera.baseZoom, shake: camera.shakeRemaining });

test('the right scene plays in each phase, long once and then short', () => {
  for (const [phase, Scene] of KINDS) {
    const fight = open({ phase });
    assert.ok(fight.scene instanceof Scene);
    assert.ok(Math.abs(play(fight) - 3.6) < 0.05);
    fight.state.startBreath(fight.boss);
    assert.ok(Math.abs(play({ ...fight, scene: fight.state.ultimateScene }) - 2) < 0.05);
  }
});

test('the hit lands exactly once, at its beat', () => {
  for (const [phase] of KINDS) for (const seen of [false, true]) {
    const fight = open({ phase, seen });
    const hits = hitsOn(fight.player);
    const wanted = DamageSystem.calculate(fight.boss, fight.player, 'normal') * 3;
    play(fight, (time) => assert.equal(hits.length, time >= fight.scene.beats.hit - 1e-6 ? 1 : 0, `${time}`));
    assert.ok(Math.abs(hits[0].amount - wanted) < 0.01);
  }
});

test('the game clock stands still, and so does everything that waits for it', () => {
  for (const [phase] of KINDS) {
    const fight = open({ phase });
    const { game, state, player, boss } = fight;
    const read = () => [game.clock, state.time, boss.time, player.pathSkill?.readyAt, player.nextAttackAt];
    const before = read();
    play(fight);
    assert.deepEqual(read(), before);
  }
});

test('afterwards nobody is hurt for 1s, he waits 1.5s and all dashes are ready', () => {
  for (const [phase] of KINDS) {
    const fight = open({ phase, prepare: ({ player, game }) => Object.assign(player, { dashCharges: 0, dashCooldownEndsAt: game.clock + 9 }) });
    const { game, player, boss } = fight;
    play(fight);
    assert.equal(player.dashCharges, CONFIG.dash.charges);
    assert.ok(player.isInvincible(game.clock + 0.95) && !player.isInvincible(game.clock + 1.05));
    assert.equal(boss.sheltered, true);
    assert.ok(Math.abs(boss.brain.restUntil - boss.time - 1.5) < 1e-6);
    frames(fight, 1.1);
    assert.equal(boss.sheltered, false);
  }
});

test('it starts and ends on the view of the fight', () => {
  for (const [phase] of KINDS) for (const seen of [false, true]) {
    const fight = open({ phase, seen, distance: 300 });
    const { state } = fight;
    const start = shown(fight);
    fight.game.update();
    const first = shown(fight);
    assert.ok(Math.hypot(first.x - start.x, first.y - start.y) < 2 && Math.abs(first.zoom - start.zoom) < 0.02, JSON.stringify([phase, seen, start, first]));
    let last = first;
    play(fight, () => { if (state.ultimateScene) last = shown(fight); });
    const end = shown(fight);
    assert.ok(Math.hypot(end.x - last.x, end.y - last.y) < 2, `${phase} ${seen} ${JSON.stringify([last, end])}`);
    assert.ok(Math.abs(end.zoom - last.zoom) < 0.02);
    frames(fight, STEP * 2);
    const after = shown(fight);
    assert.ok(Math.hypot(after.x - end.x, after.y - end.y) < 2);
  }
});

test('everyone ends inside the floor and apart', () => {
  const { center, floor } = pashFight().state.map;
  for (const [phase] of KINDS) for (let part = 0; part < 8; part++) {
    const angle = (part / 8) * Math.PI * 2;
    const edge = { x: center.x + Math.cos(angle) * (floor - 45), y: center.y + Math.sin(angle) * (floor - 45) };
    for (const [from, distance, turn] of [[center, 200, angle], [center, 0, angle], [edge, 0, angle], [edge, 80, angle + Math.PI], [center, floor - 30, angle]]) {
      const fight = open({ phase, seen: true, from, distance, turn });
      const { player, boss, state } = fight;
      play(fight, () => assert.ok([player.x, player.y].every(Number.isFinite)));
      assert.ok(state.map.reach(player) <= floor - player.radius + 0.01);
      assert.ok(Math.hypot(player.x - boss.x, player.y - boss.y) >= player.radius + boss.radius);
    }
  }
});

test('falling during a scene shows one result', () => {
  for (const [phase] of KINDS) {
    const fight = open({ phase, prepare: ({ boss }) => { boss.damageValue *= 40; } });
    const { state, player } = fight;
    let results = 0;
    const { showResult } = state;
    state.showResult = (...values) => { results++; showResult.apply(state, values); };
    player.hp = player.maxHp * 0.4;
    play(fight);
    frames(fight, 6);
    assert.deepEqual([results, state.result.won, state.ultimateScene], [1, false, null]);
  }
});

test('leaving during a scene sets the player free', () => {
  for (const [phase] of KINDS) {
    const fight = open({ phase });
    const { game, state, player } = fight;
    frames(fight, 0.8);
    assert.ok(player.captor);
    state.leave();
    assert.deepEqual([player.captor, game.currentStateName, state.mirror.staged], [null, 'Map', null]);
    assert.ok(Math.abs(player.hp - player.maxHp * 0.4) < 1);
  }
});

test('it cannot be skipped, and pausing holds it', () => {
  for (const [phase] of KINDS) {
    const fight = open({ phase });
    const { state, game } = fight;
    const time = play(fight, () => ['Escape', 'Space', 'Enter', 'KeyF', 'Mouse0'].forEach((key) => press(game, key)));
    assert.ok(Math.abs(time - 3.6) < 0.3, `${time}`);
    const held = open({ phase });
    frames(held, 0.5);
    const at = held.scene.time;
    held.state.paused = true;
    frames(held, 1);
    assert.equal(held.scene.time, at);
    assert.equal(state.ultimateScene, null);
  }
});

test('shots in the air wait for the end', () => {
  const fight = open({ prepare: ({ state }) => state.projectiles.push({ hits: 'enemies', alive: true, x: 0, y: 0, update() {}, render() {} }) });
  const { state } = fight;
  assert.equal(state.projectiles.length, 0);
  play(fight);
  assert.equal(state.projectiles.length, 1);
});

const listen = (fight) => {
  const heard = [];
  const levels = [];
  fight.state.sound = (name, options = {}) => heard.push({ name, at: fight.scene.time, gain: options.gain ?? 1 });
  fight.game.audio.hush = (level) => levels.push({ level, at: fight.scene.time });
  return { heard, levels };
};

test('One Finger is silent between the stop and the tap', () => {
  for (const seen of [false, true]) {
    const fight = open({ seen });
    const { still, tap, hit } = fight.scene.beats;
    const { heard, levels } = listen(fight);
    play(fight);
    const quiet = levels.find(({ level }) => level === 0);
    const back = levels.find(({ level, at }) => level === 1 && at > quiet.at);
    assert.ok(quiet.at <= still + STEP && back.at >= tap - 0.05 && back.at <= tap + STEP);
    assert.deepEqual(heard.filter(({ at }) => at > still && at < tap - 1e-9), []);
    assert.equal(heard.find(({ at }) => at >= tap - 1e-6).name, 'pashTap');
    assert.ok(heard.some(({ name, at }) => name === 'pashWorldFist' && Math.abs(at - hit) < STEP * 1.5));
  }
});

test('leaving in the silence brings the sound back', () => {
  const fight = open();
  const { levels } = listen(fight);
  frames(fight, 1.6);
  assert.equal(levels.at(-1).level, 0);
  fight.state.leave();
  assert.equal(levels.at(-1).level, 1);
});

test('the player skips three times, each softer', () => {
  for (const seen of [false, true]) {
    const fight = open({ seen });
    const { heard } = listen(fight);
    play(fight);
    const skips = heard.filter(({ name }) => name === 'pashSkip');
    assert.equal(skips.length, 3);
    assert.ok(skips[0].gain > skips[1].gain && skips[1].gain > skips[2].gain);
    assert.ok(skips[0].at > fight.scene.beats.skip && skips[2].at < fight.scene.beats.end);
    assert.equal(fight.scene.rings.filter(({ skip }) => skip).length, 3);
  }
});

test('nothing covers the player at the hit', () => {
  for (const [phase] of KINDS) for (const seen of [false, true]) {
    const fight = open({ phase, seen });
    const { scene, state, game } = fight;
    while (scene.time < scene.beats.hit) game.update();
    const drawn = [];
    const { drawPlayer } = scene;
    scene.drawPlayer = (...values) => { drawPlayer.apply(scene, values); drawn.length = 0; drawn.push('player'); };
    const spy = new Proxy(document.createElement('canvas').getContext('2d'), {
      get: (target, key) => {
        if (['fill', 'stroke', 'drawImage'].includes(key)) return () => drawn.push(key);
        if (key === 'fillRect') return (x, y, width, height) => { if (y <= 200 && y + height >= 520) drawn.push(`${key} ${height}`); };
        return target[key];
      },
      set: () => true,
    });
    scene.hudAlpha = () => 0;
    state.effects.clear();
    state.damageNumbers.clear();
    state.enemies = [];
    if (scene.covers) scene.renderCover(spy);
    else {
      scene.renderUnder(spy);
      scene.renderOver(spy);
      scene.renderScreen(spy);
    }
    assert.deepEqual(drawn, ['player'], `${phase} ${seen}`);
  }
});

test('never more than 3 full flashes in a second', () => {
  for (const calm of [false, true]) for (const [phase] of KINDS) for (const seen of [false, true]) {
    const fight = open({ phase, seen });
    Comfort.reduceFlashes = calm;
    const light = [];
    play(fight, () => light.push(fight.scene.glare));
    Comfort.reduceFlashes = false;
    const rises = light.flatMap((value, index) => (value > 0.1 && light[index - 1] <= 0.1 ? [index * STEP] : []));
    rises.forEach((at) => assert.ok(rises.filter((other) => other >= at && other < at + 1).length <= 3));
    assert.ok(Math.max(...light) <= (calm ? CONFIG.comfort.reducedFlash : 1));
  }
});

test('both work with every class, look and weapon', () => {
  for (const classDef of CLASSES) for (const path of [[], fullPath(classDef)]) for (const [phase] of KINDS) {
    const fight = open({ phase, seen: true, classId: classDef.id, path });
    play(fight, () => fight.game.render());
    assert.equal(fight.state.ultimateScene, null);
  }
});

test('both are drawn once while loading', () => {
  const { state } = pashFight();
  PashRehearsal.done = false;
  assert.equal(PashRehearsal.steps(state).length, PASH_SCENES.rehearsal.shares.length * 2 + 1);
  state.loadSteps().forEach((step) => step());
  assert.equal(PashRehearsal.done, true);
  assert.equal(PashRehearsal.steps(state).length, 0);
});

test('the target mark is hidden and the weapon points away from his face', () => {
  [1, 2].forEach((phase) => {
    const fight = open({ phase });
    let marks = 0;
    fight.player.lock = { render: () => { marks++; } };
    fight.state.render(fight.game.ctx);
    assert.equal(marks, 0);
    const { scene } = fight;
    const { aimAngle } = fight.player;
    assert.ok(Math.cos(aimAngle - scene.way) > 0.5, `phase ${phase}: ${aimAngle} ${scene.way}`);
  });
});
