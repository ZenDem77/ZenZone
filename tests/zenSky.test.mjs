import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { arena, cast, place, until } from './helpers/zenArena.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { BOSS_PHASE } from '../data/dungeonBosses.js';
import { RECORDINGS } from '../data/recordings.js';
import { SOUNDS } from '../data/sounds.js';
import { ZEN_KITS } from '../data/zen.js';
import { SKY_SCENE } from '../data/zenSky.js';
import { SkyBreakScene } from '../cinematics/SkyBreakScene.js';
import { Boss } from '../entities/Boss.js';
import { Tear } from '../entities/zen/Tear.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

const { phaseAt } = ZEN_KITS[3];
const below = (boss, share = phaseAt - 0.05) => { boss.hp = boss.maxHp * share; };
const scene = ({ state }) => state.storyScene instanceof SkyBreakScene;

test('on Apex the second half starts at 60% HP, everywhere else at half', () => {
  assert.equal(phaseAt, 0.6);
  for (const [difficulty, at] of [[1, BOSS_PHASE.at], [2, BOSS_PHASE.at], [3, phaseAt]]) {
    const boss = new Boss(0, 0, difficulty);
    boss.hp = boss.maxHp * (at + 0.01);
    assert.equal(boss.phase, 1);
    boss.hp = boss.maxHp * (at - 0.01);
    assert.equal(boss.phase, 2);
  }
});

test('below 60% the sky breaks open once, in a short scene that pauses the fight', () => {
  const visit = arena(1, { sky: false });
  const { boss, game, state, played } = visit;
  place(visit);
  run(game, 0.5);
  assert.equal(state.storyScene, null);
  assert.equal(state.sky, null);
  below(boss);
  until(game, () => scene(visit), 1);
  assert.ok(state.storyScene.duration <= 2.7);
  const { time } = boss;
  run(game, 1);
  assert.equal(boss.time, time);
  until(game, () => !state.storyScene, 3);
  assert.ok(state.sky);
  for (const { sound } of SKY_SCENE.sounds) assert.ok(played.includes(sound), sound);
  run(game, 3);
  assert.equal(state.storyScene, null);
});

test('the scene waits until his attack is over, and cannot be skipped', () => {
  const visit = arena(1, { sky: false });
  const { boss, game, state } = visit;
  cast(visit, 'redSlash');
  below(boss);
  run(game, 0.3);
  assert.equal(boss.state, 'windup');
  assert.equal(state.storyScene, null);
  until(game, () => scene(visit), 4);
  run(game, 0.5);
  press(game, 'Enter');
  run(game, 0.1);
  assert.ok(scene(visit));
  until(game, () => !state.storyScene, 4);
  assert.equal(state.storyScene, null);
  assert.ok(state.sky);
});

test('no sky opens on Casual or Challenger', () => {
  for (const difficulty of [1, 2]) {
    const { boss, game, state } = zenRoom(difficulty, { sky: false });
    below(boss, 0.3);
    run(game, 2);
    assert.equal(state.sky, null);
    assert.equal(state.storyScene, null);
  }
});

test('a fight saved in the second half loads with the sky open and no scene', () => {
  const { boss, game, state, player } = zenRoom(3, { sky: false });
  below(boss);
  const snapshot = JSON.parse(JSON.stringify(state.snapshot()));
  game.changeState('BossRoom', { player, snapshot });
  const loaded = game.currentState;
  assert.ok(loaded.sky);
  run(game, 1);
  assert.equal(loaded.storyScene, null);
  assert.ok(SnapshotSystem.isValid(snapshot));
  game.changeState('BossRoom', { player });
  assert.equal(game.currentState.sky, null);
});

test('the ultimate waits for the sky scene', () => {
  const visit = arena(1, { sky: false });
  const { boss, game, state } = visit;
  place(visit);
  Object.defineProperty(state, 'worldEndReady', { value: true });
  below(boss, 0.2);
  until(game, () => scene(visit) || boss.ultimate.casting, 2);
  assert.ok(scene(visit));
  until(game, () => boss.ultimate.casting, 5);
});

test('in the second half his attacks follow each other faster', () => {
  const pause = (share) => {
    const { boss } = zenRoom(3);
    boss.hp = boss.maxHp * share;
    boss.brain.begin({ intent: 'test', suits: [], moves: ['slash', 'slash'] });
    return boss.brain.advance();
  };
  assert.ok(pause(0.5) <= pause(1) * 0.75, `${pause(0.5)} against ${pause(1)}`);
});

test('in the second half Rift Step and the gold slash leave tears too, in the shape the warning showed', () => {
  for (const [id, me] of [['lunge', [640, 560]], ['redLunge', [640, 560]], ['gold', [640, 420]]]) {
    for (const [share, tears] of [[1, 0], [0.5, 1]]) {
      const visit = arena();
      const { boss, game } = visit;
      boss.hp = boss.maxHp * share;
      cast(visit, id, [640, 300], me);
      assert.equal(Boolean(boss.tear), tears === 1);
      const { radius, arcDegrees } = boss.attackSettings();
      until(game, () => boss.state !== 'windup');
      const left = boss.hazards.filter((hazard) => hazard instanceof Tear);
      assert.equal(left.length, tears, `${id} at ${share}`);
      if (!tears) continue;
      assert.ok(left[0].radius + left[0].width / 2 <= radius + 1, 'the tear reaches past the warned area');
      assert.ok(left[0].arcDegrees <= arcDegrees);
      assert.ok(left[0].delay >= 0.6);
    }
  }
});

test('an attack already coming when the second half starts keeps the shape it showed', () => {
  const visit = arena();
  const { boss, game } = visit;
  cast(visit, 'lunge', [640, 300], [640, 560]);
  below(boss);
  until(game, () => boss.state !== 'windup');
  assert.equal(boss.hazards.length, 0);
});

test('stunning Zen with a parry leaves no tear', () => {
  const visit = arena();
  const { boss, game, player } = visit;
  below(boss);
  player.tryDefend = (attacker) => { attacker.applyParryStagger(1); return true; };
  cast(visit, 'gold');
  until(game, () => boss.state !== 'windup');
  assert.equal(boss.state, 'staggered');
  assert.equal(boss.hazards.length, 0);
});

test('the sky has its own recorded sounds', () => {
  for (const { sound } of SKY_SCENE.sounds) {
    assert.ok(SOUNDS[sound], sound);
    assert.ok(RECORDINGS[sound], sound);
  }
});
