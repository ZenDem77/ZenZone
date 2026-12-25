import test from 'node:test';
import assert from 'node:assert/strict';
import { HEART, PACK, TITAN, aim, arena, call, foe, lost, wait } from './helpers/summoner.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { layWeaponDown, reachMercy, readyForEnding } from './helpers/adventure.mjs';
import { newRun, run } from './helpers/headless.mjs';
import { BEASTS, BEAST_RULES } from '../data/beasts.js';
import { getClass } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { CLASS_CRYSTAL } from '../data/items.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

const { heavyTapThreshold } = CONFIG.heavyAttack;
const RULES = CONFIG.classHeavy.summon;
const near = (actual, expected, message = '', slack = 1e-6) => assert.ok(Math.abs(actual - expected) <= slack * Math.max(1, Math.abs(expected)), `${message} ${actual} != ${expected}`);
const kinds = ({ beasts }) => beasts.list.map(({ kind }) => kind).sort().join(' ');
const awake = (setup) => { setup.beasts.note(setup.game.clock); };

test('holding and releasing the attack calls a wolf that pounces where the mouse points', () => {
  const setup = arena();
  const { game, player, beasts } = setup;
  const inside = foe(setup, 240, 0);
  const outside = foe(setup, 240, 200);
  Object.assign(game.input.mouse, { x: 640 + 240, y: 360 });
  run(game, 0.05);
  game.input.mouse.buttons.add('Mouse0');
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  run(game, heavyTapThreshold + RULES.chargeTime + 0.1);
  assert.equal(beasts.list.length, 0);
  game.input.mouse.buttons.delete('Mouse0');
  run(game, RULES.leap.time + 0.1);
  assert.equal(kinds(setup), 'wolf');
  near(lost(setup, inside), RULES.maxMultiplier);
  assert.equal(lost(setup, outside), 0);
  assert.equal(beasts.marked, inside);
  assert.ok(player.heavy.cooldownRemaining(game.clock) > 4);
});

test('a longer charge keeps the wolf longer, and only two wolves stay', () => {
  for (const [fraction, life] of [[0, RULES.life.min], [1, RULES.life.max]]) {
    const setup = arena();
    call(setup, fraction);
    wait(setup, RULES.leap.time + life - 0.2);
    assert.equal(setup.beasts.list.length, 1, `${life}`);
    wait(setup, 0.4);
    assert.equal(setup.beasts.list.length, 0, `${life}`);
  }
  const setup = arena();
  const wolves = [0, 1, 2].map(() => { call(setup); wait(setup, 0.5); return setup.beasts.list.at(-1); });
  assert.deepEqual(setup.beasts.list, wolves.slice(1));
});

test('wolves bite once a second for their share, and stop when the player has not attacked for four seconds', () => {
  const setup = arena();
  const enemy = foe(setup, 150);
  setup.beasts.call('wolf', { x: enemy.x - 60, y: enemy.y });
  const { every, multiplier } = BEASTS.wolf.strike;
  awake(setup);
  wait(setup, 0.6);
  const before = lost(setup, enemy);
  wait(setup, every * 3);
  near(lost(setup, enemy) - before, multiplier * 3);
  wait(setup, BEAST_RULES.calmAfter);
  const calm = lost(setup, enemy);
  wait(setup, 2);
  near(lost(setup, enemy), calm);
  awake(setup);
  wait(setup, 1);
  assert.ok(lost(setup, enemy) > calm);
});

test('beasts choose the last bolt target, then a boss, then the nearest fighting enemy, and never wake a sleeper', () => {
  const setup = arena();
  const { game, state, beasts } = setup;
  const sleeper = foe(setup, 60, 0, { calm: true });
  awake(setup);
  assert.equal(beasts.findPrey(state, game.clock), null);
  const far = foe(setup, 300);
  const close = foe(setup, 120);
  assert.equal(beasts.findPrey(state, game.clock), close);
  const boss = foe(setup, 350);
  boss.tierId = 'boss';
  assert.equal(beasts.findPrey(state, game.clock), boss);
  beasts.mark(far);
  assert.equal(beasts.findPrey(state, game.clock), far);
  far.alive = false;
  assert.equal(beasts.findPrey(state, game.clock), boss);
  assert.equal(sleeper.hp, 1e9);
});

test('a bolt that hits points the beasts, and beasts never leave the leash or stay stuck', () => {
  const setup = arena();
  const { state, player, beasts } = setup;
  const first = foe(setup, 0, 120);
  const enemy = foe(setup, 160);
  aim(setup, 160);
  player.attack(setup.game.clock, state);
  wait(setup, 0.5);
  assert.equal(beasts.marked, enemy);
  assert.equal(lost(setup, first), 0);
  const wolf = beasts.call('wolf', { x: player.x + BEAST_RULES.leash + 200, y: player.y });
  wait(setup, 0.1);
  assert.ok(Math.hypot(wolf.x - player.x, wolf.y - player.y) < 120);
});

test('enemies pass through beasts, and nothing can hurt or push one', () => {
  const setup = arena();
  const wolf = setup.beasts.call('wolf', { x: setup.player.x + 90, y: setup.player.y });
  assert.ok(!setup.state.enemies.includes(wolf));
  assert.equal(wolf.takeDamage, undefined);
  assert.ok(!setup.state.entities?.includes(wolf));
});

test('slowed time slows enemies but not the beasts', () => {
  const bites = (slowed) => {
    const setup = arena();
    const { game, state, player } = setup;
    const enemy = foe(setup, 150);
    setup.beasts.call('wolf', { x: enemy.x - 60, y: enemy.y });
    awake(setup);
    if (slowed) state.startTimeSlow(game.clock, 1.5, 0.5, player);
    wait(setup, 1.5);
    return lost(setup, enemy);
  };
  near(bites(true), bites(false));
});

test('bites chip the bark, glance off a raised shield, and never break a blue attack or a chain', () => {
  const { state, player, boss, game } = bossRoom('matt', { classId: 'summon' });
  Object.assign(boss, { x: player.x + 200, y: player.y, playerAngle: Math.PI, angle: Math.PI });
  const bark = boss.bark;
  const wolf = player.beasts.call('wolf', { x: boss.x - 60, y: boss.y });
  assert.equal(wolf.hit(boss, 1, game.clock, state, player.beasts).outcome, 'blocked');
  near(bark - boss.bark, boss.kit.bark.chips.beast);
  Object.assign(wolf, { x: boss.x + 60, y: boss.y });
  assert.equal(wolf.hit(boss, 1, game.clock, state, player.beasts).outcome, 'hit');

  const zen = zenRoom(3, { classId: 'summon' });
  let struck = 0;
  zen.boss.weakPoint = { onStruck: () => { struck++; }, renderLabels() {} };
  zen.boss.state = 'windup';
  zen.boss.surge = { strike: () => { struck++; return false; } };
  const bite = (attackType) => CombatSystem.resolveHit(zen.player, zen.boss, { attackType, clock: zen.game.clock, world: zen.state });
  bite('beast');
  assert.equal(struck, 0);
  bite('normal');
  assert.equal(struck, 2);
});

test('beasts leave a hidden Qyrie and her twins alone until she is found', () => {
  const { state, player, boss, game } = bossRoom('qyrie', { classId: 'summon' });
  const twin = state.spawnTwin(boss, { x: player.x + 100, y: player.y });
  Object.assign(boss, { x: player.x, y: player.y - 150, twins: [twin], revealLeft: 2, state: 'chasing' });
  player.beasts.note(game.clock);
  player.beasts.mark(boss);
  assert.equal(player.beasts.findPrey(state, game.clock), null);
  twin.alive = false;
  assert.equal(player.beasts.findPrey(state, game.clock), boss);
});

test('Blood Scent calls a hound for every kill and every eighth bolt, four at most', () => {
  const setup = arena(['houndmaster']);
  const { game, state, player } = setup;
  const enemy = foe(setup, 150);
  for (let hit = 1; hit <= 8; hit++) {
    assert.equal(kinds(setup), '', `${hit}`);
    player.onBoltHit(enemy, 'hit', game.clock, state);
  }
  assert.equal(kinds(setup), 'hound');
  for (let kill = 0; kill < 6; kill++) player.passive.onKill(foe(setup, 200, kill * 40), game.clock, state);
  assert.equal(kinds(setup), 'hound hound hound hound');
  wait(setup, BEASTS.hound.life + 0.1);
  assert.equal(kinds(setup), '');
});

test('Rush calls hounds and sends every beast at the cursor for more damage each', () => {
  const setup = arena(['houndmaster', 'packAlpha'], { minors: 4 });
  const { player } = setup;
  const enemy = foe(setup, 300);
  const outside = foe(setup, 300, 260);
  call(setup);
  wait(setup, 0.5);
  const before = lost(setup, enemy);
  aim(setup, 300);
  const { hounds, multiplier, perBeast, leap } = player.pathSkill.settings;
  assert.equal(hounds, 3);
  player.pathSkill.activate(setup.game.clock, setup.state);
  assert.equal(kinds(setup), 'hound hound hound wolf');
  wait(setup, leap.time + 0.05);
  near(lost(setup, enemy) - before, multiplier + perBeast * 4);
  assert.equal(lost(setup, outside), 0);
});

test('the bear replaces the wolves, always stays, and slams where the heavy attack points', () => {
  const setup = arena(['warden']);
  wait(setup, 0.1);
  assert.equal(kinds(setup), 'bear');
  const enemy = foe(setup, 250);
  const beside = foe(setup, 250, 90);
  aim(setup, 250);
  call(setup);
  assert.equal(kinds(setup), 'bear');
  wait(setup, setup.player.heavy.settings.leap.time + 1 / 60);
  near(lost(setup, enemy), 1.8);
  near(lost(setup, beside), 1.8);
  wait(setup, 30);
  assert.equal(kinds(setup), 'bear');
  setup.player.setPath([]);
  assert.equal(kinds(setup), '');
});

test('the bear swipes everyone in front of it, and minors make it faster and its slam wider', () => {
  const setup = arena(['warden']);
  wait(setup, 0.1);
  const pair = [foe(setup, 200, -20), foe(setup, 200, 40)];
  Object.assign(setup.beasts.guardian, { x: setup.player.x + 110, y: setup.player.y });
  setup.beasts.mark(pair[0]);
  awake(setup);
  wait(setup, 1);
  const { multiplier, sideShare } = BEASTS.bear.strike;
  near(lost(setup, pair[0]), multiplier);
  near(lost(setup, pair[1]), multiplier * sideShare);
  const better = arena(['warden', 'beastbound'], { minors: 4 });
  assert.equal(better.beasts.pace.bear, 1.05);
  assert.equal(better.player.heavy.settings.radius, 150);
  assert.deepEqual([better.player.pathSkill.settings.cooldown, better.player.pathSkill.settings.stun], [10, 0.9]);
});

test('Trade Places always moves the player 200 px, slams the old spot and stuns there', () => {
  for (const bearAt of [[60, 0], [0, -120], [-320, 40], [450, 0]]) {
    const setup = arena(['warden', 'beastbound']);
    const { game, state, player, beasts } = setup;
    state.map.obstacles = [];
    wait(setup, 0.1);
    const from = { x: player.x, y: player.y };
    const enemy = foe(setup, 70);
    let stunned = 0;
    enemy.applyStagger = (clock, seconds) => { stunned = seconds; };
    Object.assign(beasts.guardian, { x: from.x + bearAt[0], y: from.y + bearAt[1] });
    player.pathSkill.activate(game.clock, state, { x: 0, y: 0 });
    const moved = Math.hypot(player.x - from.x, player.y - from.y);
    assert.ok(moved >= Math.min(200, 200 - 1e-6), `${bearAt}: ${moved}`);
    assert.ok(Math.hypot(beasts.guardian.x - from.x, beasts.guardian.y - from.y) < 5);
    near(lost(setup, enemy), 2.5);
    near(stunned, 0.5 * enemy.controlShare);
    assert.ok(player.isInvincible(game.clock));
  }
});

test('the last upgrade of the Pact opens two final classes, and changing between them costs the same as changing paths', () => {
  const { player } = arena(['warden', 'beastbound'], { level: 90 });
  const options = ClassSystem.options(player).map((path) => path.at(-1));
  assert.ok(options.includes('titanWarden') && options.includes('wildheart'));
  player.inventory.add(CLASS_CRYSTAL.id, 0);
  player.setPath(TITAN);
  const other = ClassSystem.optionFor(player, 'wildheart');
  assert.deepEqual(other, HEART);
  assert.deepEqual(ClassSystem.cleanPath(player.classDef, HEART), HEART);
  assert.deepEqual(ClassSystem.cleanPath(player.classDef, ['houndmaster', 'packAlpha', 'wildheart']), ['houndmaster', 'packAlpha']);
});

const finish = (setup) => {
  const { player, game, state } = setup;
  const { ultimate } = player;
  ultimate.aim(state);
  ultimate.empower(game.clock);
  ultimate.land(game.clock, state);
};

test('The Great Hunt runs down a lane, fills the pack and makes it bite faster for eight seconds', () => {
  const setup = arena(PACK);
  const lane = foe(setup, 700, 60);
  const aside = foe(setup, 300, 260);
  aim(setup, 300);
  finish(setup);
  near(lost(setup, lane), 10);
  assert.equal(lost(setup, aside), 0);
  wait(setup, 0.1);
  assert.equal(kinds(setup), 'hound hound hound hound wolf wolf');
  assert.equal(setup.beasts.boost.haste, 1.4);
  wait(setup, 8);
  assert.equal(setup.beasts.boost.haste, 1);
});

test('Falling Mountain leaves a giant bear, and One Heart turns bolts into claws that hit a whole line', () => {
  const titan = arena(TITAN);
  finish(titan);
  wait(titan, 0.1);
  assert.deepEqual([titan.beasts.boost.damage, titan.beasts.boost.reach], [1.3, 1.5]);
  wait(titan, 8);
  assert.equal(titan.beasts.boost.damage, 1);

  const heart = arena(HEART);
  finish(heart);
  wait(heart, 0.2);
  assert.ok(heart.beasts.boost.merged);
  assert.equal(heart.beasts.guardian.opacity, 0);
  const line = [foe(heart, 110), foe(heart, 200)];
  aim(heart, 200);
  heart.player.fireAttack(heart.game.clock, heart.state);
  wait(heart, 0.5);
  line.forEach((enemy) => near(lost(heart, enemy), 1.5));
  wait(heart, 8);
  assert.ok(!heart.beasts.boost.merged && heart.player.claws === null);
  assert.ok(heart.beasts.guardian.opacity > 0.9);
});

test('the numbers in the texts match the numbers in the fight', () => {
  const [pack, pact] = getClass('summon').paths;
  const hunt = pack.finals[0].ultimate;
  const [mountain, heart] = pact.finals.map(({ ultimate }) => ultimate);
  near(hunt.haste, hunt.boost.haste - 1);
  near(mountain.stronger, mountain.boost.damage - 1);
  near(mountain.wider, mountain.boost.reach - 1);
  near(heart.claw, heart.boost.claws.multiplier);
  near(heart.clawEvery, heart.boost.claws.every);
});

test('beasts and their time left survive a saved moment, and broken data is ignored', () => {
  const setup = arena(['houndmaster']);
  const { game, player, beasts } = setup;
  call(setup);
  player.passive.join(game.clock, setup.state, null);
  wait(setup, 1);
  const left = beasts.list.map(({ endsAt }) => endsAt - game.clock);
  const saved = JSON.parse(JSON.stringify(beasts.save(game.clock)));
  beasts.clear();
  beasts.restore(saved, game.clock);
  assert.equal(kinds(setup), 'hound wolf');
  beasts.list.forEach(({ endsAt }, index) => near(endsAt - game.clock, left[index]));
  beasts.clear();
  for (const broken of [null, 7, 'wolf', [null], [{}], [{ kind: 'bear', x: 0, y: 0, left: 5 }], [{ kind: 'wolf', x: NaN, y: 0, left: 5 }], [{ kind: 'constructor', x: 0, y: 0, left: 5 }]]) beasts.restore(broken, game.clock);
  assert.equal(beasts.list.length, 0);
  assert.ok(SnapshotSystem);
});

test('beasts leave when the player falls or lays the weapon down', () => {
  const setup = arena(TITAN);
  wait(setup, 0.1);
  setup.player.resetMotion({ fade: true });
  assert.equal(setup.beasts.list.length, 0);
  assert.ok(setup.beasts.leaving.length > 0);
});

test('a chained Summoner can reach Zen with a bolt, and a free one cannot', () => {
  const game = newRun('summon');
  const { player } = game.currentState;
  const { bolt } = player.attackConfig;
  const range = () => { player.attack(game.clock, game.currentState); const { lifetime, settings } = game.currentState.projectiles.at(-1); return lifetime * settings.speed; };
  near(range(), bolt.range);
  player.captor = {};
  near(range(), bolt.heldRange);
  player.captor = null;
});

test('a wolf called while you are pushed into a wall lands beside it, not inside', () => {
  const setup = arena();
  const { state, player, beasts } = setup;
  Object.assign(player, { x: 700, y: state.map.height - player.radius });
  aim(setup, 0, 10);
  player.y += 15;
  call(setup);
  player.y -= 15;
  const [wolf] = beasts.of('wolf');
  assert.ok(wolf.leap);
  for (let i = 0; i < 120 && wolf.leap; i++) wait(setup, 1 / 60);
  assert.equal(wolf.leap, null);
  assert.equal(state.map.blocksEntity({ x: wolf.x, y: wolf.y, radius: wolf.radius - 0.1 }), false);
});

test('Falling Mountain never lands on the player, however close the mouse is', () => {
  const setup = arena(TITAN);
  const { state, player } = setup;
  const { castLeast, castRange } = player.ultimate.settings;
  for (const [mouse, expected] of [[5, castLeast], [castLeast + 40, castLeast + 40], [900, castRange]]) {
    aim(setup, mouse);
    player.ultimate.aim(state);
    const { x, y } = player.ultimate.center;
    near(Math.hypot(x - player.x, y - player.y), expected);
  }
});

test('the true ending can be reached with beasts out, and they stay gone', () => {
  for (const path of [PACK, HEART]) {
    const game = newRun('summon');
    const { player } = game.run;
    game.run.difficulty = 3;
    player.levelCap = 100;
    player.level = 90;
    player.setPath(path);
    readyForEnding(game);
    const state = reachMercy({ game, player });
    assert.ok(state.mercy, path.at(-1));
    assert.ok(layWeaponDown({ game }), path.at(-1));
    for (let i = 0; i < 300 && game.currentState === state; i++) {
      game.update();
      if (i % 30 === 0) game.render();
      assert.equal(player.beasts.list.length, 0, path.at(-1));
    }
  }
});
