import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { lakeVisit, wake } from './helpers/kiyo.mjs';
import { FINALS } from './helpers/solid.mjs';
import { BLESSINGS } from '../data/blessings.js';
import { KIYO_BODY } from '../data/kiyo/body.js';
import { Drink } from '../entities/reaper/Drink.js';
import { BlessingSystem } from '../systems/BlessingSystem.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { ElementSystem } from '../systems/ElementSystem.js';
import { WoundSystem } from '../systems/WoundSystem.js';

const COILS = 10;
const skipped = [];

const stage = (classId, { head: hasHead, body: hasBody, path = [], far = 105 }) => {
  const visit = wake(lakeVisit({ classId, path }));
  const { state, player, game } = visit;
  const { head } = state.lair;
  const { body } = head;
  const spot = { x: player.x, y: player.y };
  const place = () => {
    Object.assign(player, spot);
    player.hp = player.maxHp;
    Object.assign(head, { x: spot.x + (hasHead ? far : 0), y: spot.y + (hasHead ? 0 : 5000), sheltered: !hasHead });
    body.parts = hasBody ? Array.from({ length: COILS }, (_, index) => ({ x: spot.x + far - 8, y: spot.y + (index - COILS / 2) * 26, radius: 30 })) : [];
    Object.assign(body, body.parts[Math.floor(COILS / 2)] ?? { x: -1e5, y: -1e5 });
  };
  head.update = (dt, clock) => {
    head.time += dt;
    place();
    body.settleHits(clock, state);
  };
  state.lair.guard = () => {};
  state.spawner.update = () => {};
  player.beasts?.dismiss();
  place();
  const dealt = [];
  const spawn = state.damageNumbers.spawn.bind(state.damageNumbers);
  state.damageNumbers.spawn = (entry) => {
    if (entry.target !== player) dealt.push(entry);
    spawn(entry);
  };
  Object.assign(game.input.mouse, state.camera.worldToScreen({ x: spot.x + far, y: spot.y }));
  const total = (...types) => dealt.filter(({ attackType }) => types.includes(attackType)).reduce((sum, { amount }) => sum + amount, 0);
  return { ...visit, head, body, dealt, total, place };
};

const click = (classId, scene) => {
  const { game, state, total, player } = stage(classId, scene);
  press(game, 'Mouse0');
  run(game, 1 / 60);
  game.input.mouse.buttons.clear();
  game.input.released?.push?.({ code: 'Mouse0', time: game.clock });
  for (let i = 0; i < 60; i++) {
    Object.assign(game.input.mouse, state.camera.worldToScreen({ x: player.x + 105, y: player.y }));
    run(game, 1 / 60);
  }
  return total('normal');
};

for (const classId of ['melee', 'ranged', 'summon', 'mage', 'katana', 'scythe', 'dagger']) {
  test(`${classId}: a hit on the body deals half, once`, () => {
    const alone = click(classId, { head: true, body: false });
    assert.ok(alone > 0);
    const body = click(classId, { head: false, body: true });
    assert.ok(Math.abs(body / alone - 0.5) < 0.02, `${body / alone}`);
    const both = click(classId, { head: true, body: true });
    assert.ok(Math.abs(both / alone - 1) < 0.02, `${both / alone}`);
  });
}

test('a charged attack of the dagger class on the body deals half too', () => {
  const heavy = (scene) => {
    const { game, state, player, total, place } = stage('dagger', scene);
    player.current.set(1);
    const point = () => Object.assign(game.input.mouse, state.camera.worldToScreen({ x: player.x + 105, y: player.y }));
    const held = (seconds) => { for (let left = seconds * 60; left > 0; left--) { point(); place(); run(game, 1 / 60); } };
    press(game, 'Mouse0');
    game.input.mouse.buttons.add(0);
    game.input.keysDown.add('Mouse0');
    held(1);
    game.input.mouse.buttons.clear();
    game.input.keysDown.delete('Mouse0');
    held(1.5);
    return total('heavy');
  };
  const alone = heavy({ head: true, body: false });
  assert.ok(alone > 0);
  const body = heavy({ head: false, body: true });
  assert.ok(Math.abs(body / alone - 0.5) < 0.02, `${body / alone}`);
});

const cast = (classDef, branch, key, scene) => {
  const { game, state, player, total, place } = stage(classDef.id, { ...scene, path: ClassSystem.fullPath(branch, 3) });
  player.ultimate.charge = 1;
  press(game, key);
  for (let i = 0; i < 700; i++) {
    Object.assign(game.input.mouse, state.camera.worldToScreen({ x: player.x + 105, y: player.y }));
    place();
    game.update();
  }
  return total(key === 'KeyQ' ? 'ultimate' : 'skill');
};

for (const { classDef, branch } of FINALS) {
  test(`${branch.finals[0].id}: the ultimate and the skill count the body at most once per hit`, () => {
    for (const key of ['KeyQ', 'KeyE']) {
      const alone = cast(classDef, branch, key, { head: true, body: false });
      if (alone === 0) {
        skipped.push(`${branch.finals[0].id} ${key}`);
        continue;
      }
      const both = cast(classDef, branch, key, { head: true, body: true });
      const body = cast(classDef, branch, key, { head: false, body: true });
      assert.ok(both <= alone * 1.03, `${key} both ${both / alone}`);
      assert.ok(body <= alone * 0.53, `${key} body ${body / alone}`);
    }
  });
}

test('only the three skills without a hit of their own are left out', () => assert.deepEqual(skipped, ['stormlord KeyE', 'death KeyQ', 'umbra KeyQ']));

const farCoil = (visit, spot) => {
  const { body, player } = visit;
  const near = { x: player.x - 3000, y: player.y, radius: 30 };
  body.pending.clear();
  body.parts = [near, { ...spot, radius: 30 }];
  Object.assign(body, near);
  return body;
};

test('every ultimate reaches a coil that is not the nearest one', () => {
  for (const { classDef, branch } of FINALS.filter(({ branch }) => branch.finals[0].id !== 'death')) {
    const visit = stage(classDef.id, { head: false, body: true, path: ClassSystem.fullPath(branch, 3) });
    const { player, state } = visit;
    const { ultimate } = player;
    if (!ultimate.covers) continue;
    player.aimAngle = 0;
    player.aimPoint = { x: player.x + 150, y: player.y };
    ultimate.aim(state);
    if (!ultimate.center) continue;
    assert.ok(ultimate.covers(farCoil(visit, ultimate.center)), branch.finals[0].id);
    assert.ok(!ultimate.covers(farCoil(visit, { x: player.x, y: player.y + 4000 })), branch.finals[0].id);
  }
});

test('blasts, walls, cracks, dashes and drinks reach a coil that is not the nearest one', () => {
  const of = (classId, name) => {
    const found = FINALS.filter(({ classDef }) => classDef.id === classId).map(({ classDef, branch }) => stage(classDef.id, { head: false, body: true, path: ClassSystem.fullPath(branch, 3) }));
    return name ? found.find(({ player }) => player.pathSkill?.constructor.name === name) : found[0];
  };
  const spotBy = ({ player }, x = 150, y = 0) => ({ x: player.x + x, y: player.y + y });

  const mage = of('mage', 'Wildfire');
  const spot = spotBy(mage);
  const { player, state, game } = mage;
  farCoil(mage, spot);
  assert.ok(player.strikeCircle(spot, 60, { attackType: 'heavy', multiplier: 1 }, game.clock, state).includes(mage.body));
  assert.ok(player.pathSkill.enemiesWithin(state, spot, 60).includes(mage.body));
  player.pathSkill.wall = { ...spot, angle: Math.PI / 2, near: -80, far: 80 };
  assert.ok(player.pathSkill.within(state, 20).includes(mage.body));
  player.pathSkill.wall = null;

  const crack = of('melee', 'Earthsplitter');
  farCoil(crack, spotBy(crack));
  crack.player.pathSkill.crack = { x: crack.player.x, y: crack.player.y, angle: 0, length: 300, startedAt: crack.game.clock - 10, hit: new Set() };
  crack.player.pathSkill.update(0, crack.game.clock, crack.state);
  assert.ok(crack.body.pending.has('skill'));

  const dash = of('melee');
  farCoil(dash, spotBy(dash, 80));
  dash.player.heavyAttack = { hit: new Set(), angle: 0, fraction: 1, multiplier: 1 };
  dash.player.dropHeavyAfterimages = () => {};
  dash.player.updateHeavyDash({ from: { x: dash.player.x, y: dash.player.y }, direction: { x: 1, y: 0 }, traveled: 150 }, dash.game.clock, dash.state);
  assert.ok(dash.body.pending.has('heavy'));

  const reaper = of('scythe');
  const place = spotBy(reaper);
  farCoil(reaper, place);
  assert.ok(Drink.prototype.victims.call({ center: place, area: 60 }, reaper.state).includes(reaper.body));

  const answer = of('melee');
  farCoil(answer, spotBy(answer, BLESSINGS.thunderAnswer.radius));
  BlessingSystem.prototype.onDefense.call({ player: answer.player, count: () => 1, total: () => 1 }, answer.game.clock, answer.state);
  assert.ok(answer.body.pending.has('skill'));
});

test('a beast mark on a coil goes to the head and ends when Kiyo sinks', () => {
  const { player, head, body, state } = stage('summon', { head: true, body: true });
  player.markFrom([body]);
  assert.ok(player.beasts.marked === head);
  state.lair.sink(state);
  assert.ok(player.beasts.marked === null);
});

test('auto-aim, brackets and beasts pick the head, never a coil', () => {
  const { state, player, head, game } = stage('ranged', { head: true, body: true, far: 220 });
  run(game, 0.2);
  assert.equal(player.lock.target, head);
  const pack = stage('summon', { head: false, body: true });
  assert.notEqual(pack.player.beasts.findPrey(pack.state, pack.game.clock), pack.body);
  assert.equal(state.boss, head);
});

test('body hits fill no break bar, put out no blue mark and carry no element or wound', () => {
  const { state, player, head, body, game } = stage('mage', { head: false, body: true, path: [] });
  head.perform('surge', 0, state);
  const marks = head.surge.left;
  for (const attackType of ['normal', 'heavy']) body.take({ attacker: player, amount: 10, attackType, clock: game.clock, worth: 1 });
  run(game, 0.5);
  assert.equal(head.surge.left, marks);
  assert.equal(head.gauge.value, 0);
  WoundSystem.open(body, 5);
  assert.equal(WoundSystem.isOpen(body), false);
  ElementSystem.prototype.add.call({ rules: { kind: 'burn', max: 5, time: 3 } }, body, 1, state);
  assert.ok(!body.element);
  assert.ok(head.hp < head.maxHp);
});

test('a hit on the body charges the ultimate', () => {
  const { player, body, game } = stage('melee', { head: false, body: true, path: ClassSystem.fullPath(FINALS.find(({ classDef }) => classDef.id === 'melee').branch, 3) });
  player.ultimate.charge = 0;
  body.take({ attacker: player, amount: 10, attackType: 'normal', clock: game.clock, worth: 1 });
  run(game, 0.5);
  assert.ok(player.ultimate.charge > 0);
});

test('sunk coils and a diving head cannot be hit', () => {
  const visit = wake(lakeVisit());
  const { state, game } = visit;
  const { head } = state.lair;
  head.brain.update = () => {};
  run(game, 1);
  assert.ok(head.body.parts.length > 0);
  const seen = head.body.lines.flatMap((line, index) => line.filter(({ z, along }) => z > KIYO_BODY.above && (index > 0 || along >= KIYO_BODY.napeSafe)));
  assert.equal(head.body.parts.length, seen.length);
  head.perform('below', 0, state);
  run(game, 0.8);
  assert.equal(head.body.parts.length, 0);
  assert.ok(head.isInvincible(game.clock));
});

const watchFight = (seconds, look) => {
  const visit = wake(lakeVisit());
  const { state, game, player } = visit;
  for (let i = 0; i < seconds * 60; i++) {
    player.hp = player.maxHp;
    run(game, 1 / 60);
    if (i === 900) state.lair.head.hp = state.lair.head.maxHp * 0.4;
    look(state.lair.head, i, state);
  }
};

test('every piece of the body is unbroken and never bends sharply', () => {
  watchFight(60, ({ body, moveId }, i) => {
    body.lines.forEach((line, which) => line.slice(1).forEach((spot, index) => {
      const gap = Math.hypot(spot.x - line[index].x, spot.y - line[index].y);
      assert.ok(Number.isFinite(gap) && gap < KIYO_BODY.step * 2.4, `${i} ${moveId} ${which} ${index}: ${gap}`);
    }));
    const [neck] = body.lines;
    neck.slice(2).forEach((spot, index) => {
      const [from, middle] = [neck[index], neck[index + 1]];
      const turn = Math.atan2(spot.y - middle.y, spot.x - middle.x) - Math.atan2(middle.y - from.y, middle.x - from.x);
      const most = KIYO_BODY.step / KIYO_BODY.girth.nape;
      assert.ok(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= most, `${i} ${moveId} ${index}: ${turn}`);
    });
  });
});

test('the neck and head never jump', () => {
  let before = null;
  watchFight(60, ({ body, skull, moveId, state }, i) => {
    const now = [{ x: skull.x, y: skull.y, z: skull.rise }, ...body.neck.stations.slice(0, 12)].map(({ x, y, z }) => ({ x, y, z }));
    before?.forEach(({ x, y, z }, index) => {
      if (Math.max(z, now[index].z) < -1) return;
      const moved = Math.hypot(now[index].x - x, now[index].y - y);
      assert.ok(moved < 46, `${i} ${moveId} ${state} ${index}: ${moved}`);
    });
    before = now;
  });
});

test('Kiyo is never seen from head to tail', () => {
  watchFight(60, ({ body }, i, { lair }) => {
    const [neck, ...others] = body.lines;
    assert.ok(neck.at(-1).z < -2.5 || lair.head.collapsed, `${i}: the neck ends in sight`);
    others.forEach((line) => assert.ok(Math.min(line[0].z, line.at(-1).z) < -2.5, `${i}: a loose piece`));
    if (!lair.lake.contains(lair.head)) return;
    const seen = neck.filter(({ z }) => z > -1).length;
    assert.ok(seen < neck.length * 0.75, `${i}: ${seen} of ${neck.length}`);
  });
});

test('after a break Kiyo slides back into the lake and its body never swings onto land', () => {
  for (const angle of [Math.PI, 0, 1.4, -1.9]) {
    const visit = wake(lakeVisit());
    const { state, game, player, lake } = visit;
    const { lair } = state;
    const { head } = lair;
    const reach = lake.radiusAt(angle);
    const place = (distance) => Object.assign(player, { x: lake.x + Math.cos(angle) * (reach + distance), y: lake.y + Math.sin(angle) * (reach + distance), hp: player.maxHp });
    place(-60);
    run(game, 0.5);
    head.collapse(state);
    let before = null;
    let slid = false;
    for (let i = 0; i < 7.5 * 60; i++) {
      place(-160);
      run(game, 1 / 60);
      if (i < 60) continue;
      slid ||= head.script?.name === 'slip';
      const { skull, body } = head;
      const most = Math.max(0, lair.ashore(skull)) + 40;
      const stray = body.neck.stations.filter((spot) => spot.z > -1 && lair.ashore(spot) > most);
      assert.ok(stray.length === 0, `${angle} ${i}: ${stray.length} pieces on land`);
      if (before && Math.max(before.rise, skull.rise) > -1) assert.ok(Math.hypot(skull.x - before.x, skull.y - before.y) < 46, `${angle} ${i}: the head jumps`);
      before = skull;
    }
    assert.ok(slid);
  }
});
