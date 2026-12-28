import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { lakeVisit, placeFromShore, stepIn, wake, watch } from './helpers/kiyo.mjs';
import { CONFIG } from '../data/config.js';
import { LAKE_DRESSING } from '../data/kiyo/dressing.js';
import { KIYO_FEEL } from '../data/kiyo/feel.js';
import { KIYO } from '../data/kiyo/fight.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { KiyoParting } from '../entities/kiyo/KiyoParting.js';
import { KiyoWatcher } from '../entities/kiyo/KiyoWatcher.js';
import { LakeArt } from '../render/kiyo/LakeArt.js';
import { ShedSkin } from '../render/kiyo/ShedSkin.js';

const fight = (options) => {
  const visit = wake(lakeVisit(options));
  visit.head = visit.state.lair.head;
  visit.state.spawner.update = () => {};
  visit.head.brain.update = () => {};
  run(visit.game, 0.2);
  return visit;
};

const heard = ({ state }) => {
  const names = [];
  const { sound } = state;
  state.sound = (name, options) => {
    names.push(name);
    sound.call(state, name, options);
  };
  return names;
};

const perform = ({ head, state, player }, id) => {
  Object.assign(player, { guardUntil: -Infinity, invincibleUntil: -Infinity, hp: player.maxHp });
  head.doubled = false;
  head.perform(id, 0, state);
  head.doubled = false;
};

const until = ({ game }, seconds, done, each = () => {}) => {
  for (let frame = 0; frame < seconds * 60 && !done(); frame++) {
    run(game, 1 / 60);
    each();
  }
  assert.ok(done(), 'it never happened');
};

const walk = (visit, seconds, { from, distance = 70, speed = 150 }) => {
  const { lake, state } = visit;
  let angle = from;
  for (let frame = 0; frame < seconds * 60; frame++) {
    angle += speed / 60 / lake.radiusAt(angle);
    placeFromShore(visit, distance, angle);
    state.updateRealtime(1 / 60);
  }
  return angle;
};

const apart = (one, two) => Math.hypot(one.x - two.x, one.y - two.y);
const ashore = ({ state }, spot) => state.lair.ashore(spot);

test('a coil closes in front of the player as well, and the view creeps closer with every squeeze', () => {
  const visit = fight();
  const { head, player, game, state } = visit;
  assert.deepEqual(head.body.front, []);
  perform(visit, 'coil');
  until(visit, 2, () => player.captor);
  const views = new Map();
  let front = 0;
  until(visit, 3, () => !player.captor, () => {
    if (!head.grip) return;
    const lines = head.body.front;
    lines.flat().forEach(({ y }) => assert.ok(y > player.y));
    front = Math.max(front, lines.flat().length);
    views.set(head.grip.squeezed, state.camera.closer);
  });
  assert.ok(front > 6, `${front}`);
  assert.equal(views.size, KIYO.hold.squeezes + 1);
  const steps = [...views.values()];
  steps.slice(1).forEach((closer, index) => assert.ok(closer > steps[index], `${steps}`));
  assert.ok(steps.at(-1) <= Math.max(...KIYO_FEEL.coil.closer));
  run(game, 2);
  assert.ok(Math.abs(state.camera.closer - 1) < 0.01);
  assert.deepEqual(head.body.front, []);
});

test('the whirlpool pulls the lily pads in and lets them go again', () => {
  const visit = fight();
  const { head, state, player } = visit;
  const { storm } = state.lair;
  const pads = [60, 110, 160].map((away) => ({ x: player.x + away, y: player.y, phase: 1 }));
  const still = pads.map((pad) => storm.tossed(pad));
  still.forEach(({ x, y }) => assert.ok(Math.hypot(x, y) < 1));
  perform(visit, 'dragUnder');
  player.guardUntil = Infinity;
  run(visit.game, KIYO.moves.dragUnder.windup - 0.1);
  assert.ok(storm.whirl.strength > 0.8);
  pads.forEach((pad) => {
    const { x, y } = storm.tossed(pad);
    assert.ok(apart({ x: pad.x + x, y: pad.y + y }, storm.whirl) < apart(pad, storm.whirl) - 10);
  });
  run(visit.game, 2.5);
  assert.equal(head.moveId === 'dragUnder' && head.state === 'windup', false);
  pads.forEach((pad) => {
    const { x, y } = storm.tossed(pad);
    assert.ok(Math.hypot(x, y) < 1);
  });
});

test('being dragged under turns the screen dark and the sound dull, and it is clear again before the player is free', () => {
  const visit = fight();
  const { player, state } = visit;
  const dull = [];
  state.muffle = (duration) => dull.push(duration);
  const names = heard(visit);
  perform(visit, 'dragUnder');
  until(visit, 2, () => player.captor);
  assert.ok(names.includes('kiyoWhirl'));
  let deepest = 0;
  let last = 0;
  until(visit, 3, () => !player.captor, () => {
    if (!player.captor) return;
    last = state.lair.lens.deep;
    deepest = Math.max(deepest, last);
  });
  assert.ok(deepest > 0.95);
  assert.ok(last < 0.2, `${last}`);
  assert.equal(dull.length, 1);
  assert.equal(names.filter((name) => name === 'kiyoUnder').length, 1);
});

test('a coil on the spot does not darken the screen', () => {
  const visit = fight();
  perform(visit, 'coil');
  until(visit, 2, () => visit.player.captor);
  until(visit, 3, () => !visit.player.captor, () => assert.equal(visit.state.lair.lens.deep, 0));
});

test('a bite stops time for a blink, wets the edges of the screen and never covers the middle', () => {
  const visit = fight();
  const { player, state, game } = visit;
  const names = heard(visit);
  const { lens } = state.lair;
  perform(visit, 'strike');
  let stops = 0;
  until(visit, 3, () => lens.drops.length > 0, () => { stops = Math.max(stops, game.time.phases.filter(({ type }) => type === 'stop').reduce((sum, { duration }) => sum + duration, 0)); });
  assert.ok(player.hp < player.maxHp);
  stops = Math.max(stops, game.time.phases.filter(({ type }) => type === 'stop').reduce((sum, { duration }) => sum + duration, 0));
  assert.ok(stops > 0.03 && stops < 0.25, `${stops}`);
  assert.ok(names.includes('kiyoDrench'));
  const { width } = CONFIG.canvas;
  const { margin } = KIYO_FEEL.drips;
  for (let frame = 0; frame < 60; frame++) {
    lens.drops.forEach(({ x }) => assert.ok(x < margin || x > width - margin, `${x}`));
    run(game, 1 / 60);
  }
  run(game, KIYO_FEEL.drips.life[1]);
  assert.equal(lens.drops.length, 0);
});

test('a lunge through the water throws up a wall behind the head, on land it does not', () => {
  const visit = fight();
  const { head, player, game } = visit;
  perform(visit, 'strike');
  player.guardUntil = Infinity;
  let most = 0;
  until(visit, 2, () => head.state !== 'windup', () => {
    most = Math.max(most, head.surf.marks.length);
    const ahead = { x: Math.cos(head.angle), y: Math.sin(head.angle) };
    if (head.lunging) head.surf.marks.forEach(({ x, y }) => assert.ok((x - head.x) * ahead.x + (y - head.y) * ahead.y < 30));
  });
  assert.ok(most >= 3, `${most}`);
  run(game, 2);
  assert.equal(head.surf.marks.length, 0);
});

test('phase 2 makes the lake rough, tears the lily pads and brings the drowned trees down, until Kiyo is gone', () => {
  const visit = fight();
  const { head, state, game, player } = visit;
  const { storm } = state.lair;
  const names = heard(visit);
  assert.equal(storm.rough, 0);
  assert.ok(storm.snags.length >= 4 && storm.snags.every(({ down }) => down === 0));
  head.hp = head.maxHp * 0.45;
  for (let frame = 0; frame < 6 * 60; frame++) {
    player.guardUntil = Infinity;
    run(game, 1 / 60);
  }
  assert.equal(storm.rough, 1);
  assert.ok(storm.snags.every(({ down }) => down === 1));
  assert.ok(['kiyoStorm', 'snagCrack', 'snagFall'].every((name) => names.includes(name)), `${[...new Set(names)]}`);
  const pads = Array.from({ length: 40 }, (_, index) => ({ x: visit.lake.x + index * 5, y: visit.lake.y, phase: index * 0.7 }));
  const torn = pads.filter((pad) => storm.tossed(pad).torn > 0).length;
  assert.ok(torn > 8 && torn < 36, `${torn}`);
  assert.ok(state.lair.beds(player).some(({ name }) => name === 'kiyoRough'));
  state.lair.sink(state);
  watch(visit, 4);
  assert.equal(storm.rough, 0);
  assert.ok(storm.snags.every(({ down }) => down === 1));
  state.lair.reset(state);
  assert.ok(state.lair.storm.snags.every(({ down }) => down === 0));
});

test('the drowned trees stand in the water, clear of the logs on the shore', () => {
  const { state, lake } = lakeVisit();
  const { snags } = state.lair.storm;
  const logs = LAKE_DRESSING.trunks.list.map(({ angle, out }) => LakeArt.spot(lake, angle, out));
  for (const snag of snags) {
    assert.ok(lake.contains(snag, -24));
    logs.forEach((log) => assert.ok(apart(snag, log) > 90, `${snag.x} ${snag.y}`));
    state.map.landscape.rivers?.forEach((river) => assert.ok(!river.contains?.(snag)));
  }
});

test('Snow stops at the shore, stares at the water and never goes in, also while Kiyo hunts', () => {
  const { near, keep } = KIYO_FEEL.snow;
  const calm = lakeVisit();
  const names = heard(calm);
  placeFromShore(calm, near - 60);
  watch(calm, 2);
  const { companion } = calm.state;
  assert.equal(companion.pose.mood, 'dread');
  assert.equal(companion.pose.face, 'wide');
  assert.ok(ashore(calm, companion) > ashore(calm, calm.player));
  assert.ok(names.includes('snowWhimper'));
  placeFromShore(calm, -90);
  watch(calm, 1.5);
  assert.ok(ashore(calm, companion) > keep - 12, `${ashore(calm, companion)}`);
  const hunted = fight();
  watch(hunted, 1);
  assert.ok(ashore(hunted, hunted.state.companion) > keep - 12);
  placeFromShore(calm, near + 200);
  watch(calm, 1);
  assert.notEqual(companion.pose.mood, 'dread');
});

test('walking along the shore can draw two eyes that follow, and they sink when the player stops', () => {
  const visit = lakeVisit();
  const { state, lake } = visit;
  const names = heard(visit);
  placeFromShore(visit, 70, 3);
  const eyes = new KiyoWatcher(lake, visit.player);
  state.lair.glimpse = eyes;
  state.lair.glimpseIn = 99;
  const end = walk(visit, 4, { from: 3 });
  assert.equal(state.lair.glimpse, eyes);
  assert.ok(eyes.eyes.open > 0.5 || eyes.blinking);
  assert.ok(lake.contains(eyes.center, -60));
  const behind = Math.atan2(eyes.center.y - lake.y, eyes.center.x - lake.x) - end;
  assert.ok(Math.abs(Math.atan2(Math.sin(behind), Math.cos(behind))) < 0.45, `${behind}`);
  watch(visit, KIYO_FEEL.watcher.still + KIYO_FEEL.watcher.sink + 0.3);
  assert.notEqual(state.lair.glimpse, eyes);
  assert.ok(names.includes('kiyoGone'));
});

test('the eyes only follow somebody who walks beside the water', () => {
  const visit = lakeVisit();
  const { lair } = visit.state;
  placeFromShore(visit, 80);
  watch(visit, 1);
  assert.equal(lair.canBeWatched(visit.player), false);
  walk(visit, 1, { from: Math.PI });
  assert.equal(lair.canBeWatched(visit.player), true);
  walk(visit, 1, { from: Math.PI, distance: 420 });
  assert.equal(lair.canBeWatched(visit.player), false);
  walk(visit, 1, { from: Math.PI, distance: -60 });
  assert.equal(lair.canBeWatched(visit.player), false);
});

test('before anything shows, birds leave, the rain dulls and ripples run toward the player', () => {
  const visit = lakeVisit();
  const { state, player, lake } = visit;
  const { lair, wildlife } = state;
  placeFromShore(visit, 60);
  wildlife.flocks = [];
  wildlife.travelers = [];
  wildlife.travelIn = 99;
  state.weather.beds = () => [{ name: 'rainfall', level: 1 }];
  lair.glimpseIn = 99;
  watch(visit, 1);
  assert.equal(state.weatherBeds(player)[0].level, 1);
  assert.equal(lair.omens.ripples.length, 0);
  const names = heard(visit);
  lair.glimpseIn = KIYO_FEEL.omens.before - 0.01;
  watch(visit, 1.2);
  assert.equal(lair.glimpse, null);
  assert.ok(wildlife.travelers.length >= KIYO_FEEL.omens.birds.count[0]);
  assert.ok(names.includes('birdStartle') && names.includes('kiyoOmen'));
  assert.ok(state.weatherBeds(player)[0].level < 0.6);
  assert.ok(lair.omens.ripples.length > 0);
  const [ripple] = lair.omens.ripples;
  const before = apart(lair.omens.crest(ripple), player);
  watch(visit, 0.3);
  assert.ok(apart(lair.omens.crest(ripple), player) < before - 20);
  watch(visit, 4);
  assert.ok(lake.contains(lair.glimpse?.center ?? lake, 0));
  lair.glimpseIn = 99;
  watch(visit, 4);
  assert.equal(state.weatherBeds(player)[0].level, 1);
});

test('the first second in the water sends the same signs', () => {
  const visit = lakeVisit();
  visit.state.lair.glimpseIn = 99;
  stepIn(visit, 0.9);
  assert.equal(visit.state.lair.stage, 'hush');
  assert.ok(visit.state.lair.omens.level > 0.5);
  assert.ok(visit.state.lair.omens.ripples.length > 0);
});

test('after a win a fresh skin lies on open ground, and one slow wake follows the player out', () => {
  const visit = fight();
  const { state, game, lake } = visit;
  assert.equal(state.lair.freshSkin, false);
  state.lair.head.hp = 1;
  run(game, 1 / 60);
  while (state.storyScene) game.update();
  const names = heard(visit);
  assert.equal(state.lair.freshSkin, true);
  state.lair.glimpseIn = 99;
  placeFromShore(visit, KIYO_FEEL.parting.away + 20);
  watch(visit, 0.2);
  const wakeAfter = state.lair.glimpse;
  assert.ok(wakeAfter instanceof KiyoParting);
  assert.deepEqual(wakeAfter.stations, []);
  assert.equal(wakeAfter.eyes, null);
  assert.ok(names.includes('kiyoParting'));
  const from = ashore(visit, wakeAfter.center);
  watch(visit, 3);
  assert.ok(ashore(visit, wakeAfter.center) > from + 60);
  assert.ok(lake.contains(wakeAfter.center, -20));
  state.lair.glimpseIn = 99;
  watch(visit, KIYO_FEEL.parting.time);
  assert.equal(state.lair.glimpse, null);
  watch(visit, 3);
  assert.equal(state.lair.glimpse, null);
});

test('no tree, stone, log or older skin lies on the fresh skin', () => {
  const { state, lake } = lakeVisit();
  const { shed, fresh, trunks } = LAKE_DRESSING;
  const skin = ShedSkin.spine(LakeArt.spot(lake, fresh.angle, fresh.out), fresh);
  const old = ShedSkin.spine(LakeArt.spot(lake, shed.angle, shed.out), shed);
  for (const spot of skin) {
    assert.ok(!lake.contains(spot, spot.half + 6));
    state.map.landscape.props.forEach((prop) => assert.ok(apart(prop, spot) - spot.half > 30, `${prop.kind} ${prop.x} ${prop.y}`));
    old.forEach((other) => assert.ok(apart(other, spot) > other.half + spot.half + 40));
    trunks.list.forEach(({ angle, out, width }) => assert.ok(apart(LakeArt.spot(lake, angle, out), spot) > spot.half + width));
  }
  assert.ok(KIYO_LAKE.rest > 0);
});
