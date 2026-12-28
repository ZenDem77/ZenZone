import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { lakeVisit, placeFromShore, stepIn, stepOut, watch } from './helpers/kiyo.mjs';
import { FirstSight } from '../cinematics/kiyo/FirstSight.js';
import { KIYO_BODY } from '../data/kiyo/body.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { FIRE_SPOTS } from '../data/friends.js';
import { LAKE_DRESSING } from '../data/kiyo/dressing.js';
import { LakeArt } from '../render/kiyo/LakeArt.js';
import { ShedSkin } from '../render/kiyo/ShedSkin.js';
import { KiyoGlimpse } from '../entities/kiyo/KiyoGlimpse.js';
import { KiyoLog } from '../world/KiyoLog.js';
import { Run } from '../world/Run.js';
import { SaveSystem } from '../systems/SaveSystem.js';

test('older and damaged saves start without Kiyo news', () => {
  for (const data of [undefined, null, {}, { seen: 'yes', beaten: 1, owed: 'x', rest: 'soon' }, { rest: -4 }, { rest: Infinity }]) {
    assert.deepEqual(new KiyoLog(data).serialize(), { seen: false, beaten: false, owed: false, rest: 0 });
  }
  assert.equal(new KiyoLog({ rest: 9999 }).rest, 180);
});

test('a save keeps what the run knows about Kiyo', () => {
  const log = { seen: true, beaten: true, owed: true, rest: 42 };
  assert.deepEqual(new KiyoLog(new KiyoLog(log).serialize()).serialize(), log);
  const { game } = lakeVisit();
  Object.assign(game.run.kiyo, log);
  const saved = JSON.parse(JSON.stringify(SaveSystem.serialize(game.run)));
  assert.deepEqual(Run.restore(saved, 1).kiyo.serialize(), log);
  game.saveRun();
  assert.deepEqual(SaveSystem.load(1).kiyo, log);
});

test('only Lake Stillwater is a lair', () => {
  const { state } = lakeVisit();
  assert.deepEqual(state.water.ponds.filter(({ lair }) => lair).map(({ x, y }) => [x, y]), [[2600, 3080]]);
});

test('glimpses start after the first sight, only near the lake, and hush the fish', () => {
  const visit = lakeVisit({ seen: false });
  watch(visit, 30);
  assert.equal(visit.state.lair.glimpsesShown, 0);
  visit.state.lair.log.seen = true;
  watch(visit, 30);
  assert.ok(visit.state.lair.glimpsesShown >= 2 && visit.state.lair.glimpsesShown <= 5);
  visit.state.lair.glimpseIn = 1;
  watch(visit, 0.1);
  assert.equal(visit.state.lair.fishDown, true);
  Object.assign(visit.state.wildlife, { leaps: [], leapIn: 0 });
  watch(visit, 0.1);
  assert.equal(visit.state.wildlife.leaps.length, 0);
  const shown = visit.state.lair.glimpsesShown;
  placeFromShore(visit, 1500);
  watch(visit, 30);
  assert.equal(visit.state.lair.glimpsesShown, shown);
});

test('a glimpse never shows the whole body: at least one end is lost in the deep', () => {
  for (const kind of KIYO_LAKE.glimpses.kinds) {
    const glimpse = new KiyoGlimpse(kind, { x: 0, y: 0 }, 0, 1);
    for (let i = 0; i < glimpse.look.time * 60 - 1; i++) {
      glimpse.update(1 / 60);
      const { stations } = glimpse;
      if (!stations.length) continue;
      assert.ok(stations[0].z < -2.5, `${kind} ${i}`);
      if (kind !== 'tail') assert.ok(stations.at(-1).z < -2.5, `${kind} ${i}`);
      stations.slice(1).forEach((spot, index) => assert.ok(Math.hypot(spot.x - stations[index].x, spot.y - stations[index].y) < KIYO_BODY.step * 1.5, `${kind} ${i} ${index}`));
    }
  }
});

test('every glimpse can be shown, also the two eyes in front of the player', () => {
  const visit = lakeVisit();
  placeFromShore(visit, 60);
  const { lair, camera } = visit.state;
  for (const kind of KIYO_LAKE.glimpses.kinds) assert.equal(lair.place(kind, camera.visibleBounds(), visit.player).kind, kind);
  const { center } = lair.place('eyes', camera.visibleBounds(), visit.player);
  assert.ok(visit.lake.contains(center, -60));
  assert.ok(Math.hypot(center.x - visit.player.x, center.y - visit.player.y) < 260);
});

test('the lake grows to the west and leaves the fire, the stone and the trees dry', () => {
  const { state, lake } = lakeVisit();
  const { landscape } = state.map;
  assert.ok(lake.radiusAt(Math.PI) > 520);
  const awayFrom = ({ x, y }) => Math.hypot(x - lake.x, y - lake.y) - lake.radiusAt(Math.atan2(y - lake.y, x - lake.x));
  assert.ok(awayFrom({ x: 2650, y: 3690 }) > KIYO_LAKE.shore);
  landscape.props.forEach((prop) => assert.ok(awayFrom(prop) > 8, `${prop.kind} ${prop.x} ${prop.y}`));
  state.water.ponds.filter((pond) => pond !== lake && !pond.flows).forEach((pond) => assert.ok(Math.hypot(pond.x - lake.x, pond.y - lake.y) > pond.maxRadius + 60));
});

test('no tree, stone or ruin stands on the shed skin or the drowned trunks', () => {
  const { state, lake } = lakeVisit();
  const { shed, trunks } = LAKE_DRESSING;
  const skin = ShedSkin.spine(LakeArt.spot(lake, shed.angle, shed.out));
  const logs = trunks.list.flatMap(({ angle, out, turn, length, width }) => {
    const { x, y } = LakeArt.spot(lake, angle, out);
    const way = angle + Math.PI + turn;
    return Array.from({ length: 9 }, (_, index) => ({ x: x + (Math.cos(way) * length * index) / 8, y: y + (Math.sin(way) * length * index) / 8, half: width / 2 }));
  });
  for (const prop of state.map.landscape.props) {
    for (const spot of [...skin, ...logs]) assert.ok(Math.hypot(prop.x - spot.x, prop.y - spot.y) - spot.half > 30, `${prop.kind} ${prop.x} ${prop.y}`);
  }
});

test('Casual and Challenger have no lair', () => {
  const visit = lakeVisit();
  assert.ok(visit.state.lair);
  for (const difficulty of [1, 2]) {
    visit.game.run.difficulty = difficulty;
    visit.game.changeState('Map', { resume: true, rescale: true, player: visit.player });
    assert.equal(visit.state.lair, null);
  }
});

test('two seconds in the lake wake Kiyo and 1.9 do not', () => {
  const visit = lakeVisit();
  stepIn(visit, 0.5);
  assert.equal(visit.state.lair.stage, 'hush');
  run(visit.game, 1.4);
  assert.equal(visit.state.lair.stage, 'circle');
  run(visit.game, 0.15);
  assert.equal(visit.state.lair.stage, 'awake');
});

test('the circling shadow opens its eyes only just before it strikes', () => {
  const visit = lakeVisit();
  const { lair } = visit.state;
  stepIn(visit, 1.2);
  assert.equal(lair.circleEyes(visit.player).open, 0);
  run(visit.game, 0.7);
  const { open, skull } = lair.circleEyes(visit.player);
  assert.equal(lair.stage, 'circle');
  assert.ok(open > 0.8);
  assert.ok(Math.abs(Math.hypot(skull.x - visit.player.x, skull.y - visit.player.y) - 150) < 1);
});

test('leaving starts the count again, and rivers do not count', () => {
  const visit = lakeVisit();
  stepIn(visit, 1.5);
  stepOut(visit, 0.1);
  assert.equal(visit.state.lair.soaked, 0);
  stepIn(visit, 1.5);
  assert.notEqual(visit.state.lair.stage, 'awake');
  Object.assign(visit.player, { x: 2300, y: 1820 });
  assert.ok(visit.state.water.inWater(visit.player));
  run(visit.game, 4);
  assert.equal(visit.state.lair.soaked, 0);
});

test('time in the water stands still while the game is paused', () => {
  const visit = lakeVisit();
  stepIn(visit, 1.9);
  visit.state.paused = true;
  run(visit.game, 5);
  assert.equal(visit.state.lair.stage, 'circle');
});

test('while Kiyo rests nothing wakes, and rest counts play time', () => {
  const visit = lakeVisit();
  visit.state.lair.log.rest = 10;
  stepIn(visit, 5);
  assert.equal(visit.state.lair.stage, 'calm');
  assert.ok(Math.abs(visit.state.lair.log.rest - 5) < 0.05);
});

test('a save made in the lake does not start a fight on loading', () => {
  const visit = lakeVisit();
  stepIn(visit, 1.9);
  visit.game.changeState('Map', { resume: true, player: visit.player, at: { x: visit.player.x, y: visit.player.y } });
  assert.equal(visit.state.lair.soaked, 0);
  assert.equal(visit.state.lair.stage, 'calm');
});

test('the nearest shore is dry ground beside the lake', () => {
  const { state, lake } = lakeVisit();
  for (let angle = 0; angle < 6.2; angle += 0.4) {
    const shore = state.lair.nearestShore({ x: lake.x + Math.cos(angle) * 100, y: lake.y + Math.sin(angle) * 100 });
    assert.equal(state.water.inWater(shore), false);
    assert.equal(state.map.blocksCircle({ ...shore, radius: 20 }), false);
    assert.ok(lake.contains(shore, KIYO_LAKE.shore));
  }
});

const standAtShore = (visit) => placeFromShore(visit, 60);

test('the first sight plays once per world, also on older Apex saves', () => {
  const visit = lakeVisit({ seen: false });
  standAtShore(visit);
  run(visit.game, 0.1);
  assert.ok(visit.state.storyScene instanceof FirstSight);
  visit.state.storyScene.time = 1;
  visit.state.storyScene.skip();
  visit.state.storyScene.time = 0;
  watch(visit, KIYO_LAKE.sight.duration - 0.2);
  assert.ok(visit.state.storyScene);
  assert.equal(visit.game.run.kiyo.seen, false);
  watch(visit, 0.4);
  assert.equal(visit.state.storyScene, null);
  assert.equal(visit.game.run.kiyo.seen, true);
  assert.equal(SaveSystem.load(1).kiyo.seen, true);
  run(visit.game, 2);
  assert.equal(visit.state.storyScene, null);
});

test('the first sight never plays beside a story campfire, only after it is out of view', () => {
  const visit = lakeVisit({ seen: false });
  const { game, state, player } = visit;
  game.run.quests.finished = ['pages', 'witness', 'keybearer'];
  state.quests.accept('campfires', state.settlements.residents.find(({ id }) => id === 'ysolde'), state);
  Object.assign(player, { x: FIRE_SPOTS.qyrie.x, y: FIRE_SPOTS.qyrie.y + 60 });
  state.camera.follow(player, state.map, 0);
  assert.ok(state.lair.inView(state.camera.visibleBounds()));
  run(game, 1);
  assert.ok(state.storyScene === null);
  game.run.story.remember('fires', 'qyrie');
  run(game, 0.5);
  assert.ok(state.storyScene === null);
  standAtShore(visit);
  run(game, 0.2);
  assert.ok(state.storyScene instanceof FirstSight);
});

test('the first sight waits while Ebba is being walked home beside the lake', () => {
  const visit = lakeVisit({ seen: false });
  const { game, state, player } = visit;
  game.run.quests.finished = ['pages'];
  state.quests.accept('witness', state.settlements.residents.find(({ id }) => id === 'hroald'), state);
  const quest = game.run.quests.find('witness');
  standAtShore(visit);
  Object.assign(quest, { stage: 2, site: { x: player.x - 80, y: player.y } });
  run(game, 0.5);
  assert.ok(state.storyScene === null);
  quest.site = { x: player.x - 2000, y: player.y };
  Object.assign(state.quests.kinds.escort.walker, quest.site);
  run(game, 0.2);
  assert.ok(state.storyScene instanceof FirstSight);
});

test('the first sight shows a back, a shadow and two eyes, never a whole snake', () => {
  const visit = lakeVisit({ seen: false });
  standAtShore(visit);
  run(visit.game, 0.1);
  const scene = visit.state.storyScene;
  const { hump, shadow, eyes } = KIYO_LAKE.sight;
  let opened = 0;
  while (!scene.finished) {
    scene.update(1 / 60);
    const parts = [[scene.hump, hump.from], [scene.shadow, shadow.from]].filter(([part, start]) => scene.time >= start && part.alive);
    parts.forEach(([{ stations }]) => assert.ok(stations[0].z < -2.5 && stations.at(-1).z < -2.5, `${scene.time}`));
    if (scene.eyes > 0) opened++;
  }
  assert.ok(opened > 60 && opened < 100);
  assert.ok(eyes.from > shadow.from && shadow.from > hump.from);
  const { gaze } = scene;
  assert.ok(visit.lake.contains(gaze, -100));
  assert.ok(Math.hypot(gaze.x - visit.player.x, gaze.y - visit.player.y) < 300);
});

test('it waits for a fight to end, and calm enemies do not hold it back', () => {
  const visit = lakeVisit({ seen: false });
  standAtShore(visit);
  const { state, player } = visit;
  const enemy = state.spawner.createEnemy('elite', { x: player.x - 700, y: player.y }, 60);
  state.enemies.push(enemy);
  enemy.state = 'chasing';
  assert.equal(state.lair.waitsToBeSeen(state), false);
  enemy.state = 'idle';
  assert.equal(state.lair.waitsToBeSeen(state), true);
});

test('nothing in the world moves or hurts while it plays', () => {
  const visit = lakeVisit({ seen: false });
  standAtShore(visit);
  run(visit.game, 0.1);
  const { hp, x, y } = visit.player;
  run(visit.game, 3);
  assert.deepEqual({ hp: visit.player.hp, x: visit.player.x, y: visit.player.y }, { hp, x, y });
});

test('the view covers the whole screen when the camera steps back', () => {
  const { state } = lakeVisit();
  const { camera } = state;
  camera.frame(2600, 3080, 0.7);
  camera.zoom = 0.7;
  const { left, right, top, bottom } = camera.visibleBounds();
  assert.ok(right - left >= camera.viewWidth / 0.7 && bottom - top >= camera.viewHeight / 0.7);
});
