import test from 'node:test';
import assert from 'node:assert/strict';
import { DEATH, LAUGHING, PSYCHO, arena, chain, click, cut, dash, foe, slash, wait } from './helpers/reaper.mjs';
import { BLOOD } from '../data/reaper/blood.js';
import { CHAIN_CUTS } from '../data/reaper/chains.js';
import { TEMPER } from '../data/reaper/temper.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { WoundSystem } from '../systems/WoundSystem.js';
import { Comfort } from '../systems/Comfort.js';

const near = (actual, expected, message, slack = 1e-6) => assert.ok(Math.abs(actual - expected) <= slack, `${message ?? ''} ${actual} != ${expected}`);
const share = ({ player }) => player.hp / player.maxHp;
const hits = (enemy) => {
  const seen = [];
  let { hp } = enemy;
  Object.defineProperty(enemy, 'hp', { get: () => hp, set: (value) => { if (value < hp) seen.push(hp - value); hp = value; } });
  return seen;
};
const hurt = ({ game, state, player }, enemy, attackType = 'normal') => CombatSystem.resolveHit(player, enemy, { attackType, clock: game.clock, world: state });
const watch = (setup) => {
  const cuts = [];
  const { strike: own } = setup.player;
  setup.player.strike = (settings, plan, ...rest) => { cuts.push(plan.id ?? 'swing'); return own.call(setup.player, settings, plan, ...rest); };
  return cuts;
};
const hold = (setup, seconds) => {
  const { game } = setup;
  game.input.mouse.buttons.add('Mouse0');
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  wait(setup, seconds);
  game.input.mouse.buttons.delete('Mouse0');
};

test('E changes with the clicks before it', () => {
  for (const [keys, expected] of [['LLEE', ['swing', 'swing', 'wound1', 'wound2']], ['LLLEEE', ['swing', 'swing', 'swing', 'butchery1', 'butchery2', 'butchery3']], ['EEE', ['pounce', 'pounce', 'pounce']], ['ELLEEE', ['pounce', 'swing', 'swing', 'butchery1', 'butchery2', 'butchery3']], ['LELLEEE', ['swing', 'carve', 'swing', 'swing', 'butchery1', 'butchery2', 'butchery3']], ['LEEE', ['swing', 'carve', 'pounce', 'pounce']], ['LLEELLEEE', ['swing', 'swing', 'wound1', 'wound2', 'swing', 'swing', 'butchery1', 'butchery2', 'butchery3']]]) {
    const setup = arena(LAUGHING);
    foe(setup, 90);
    const cuts = watch(setup);
    chain(setup, keys);
    assert.deepEqual(cuts, expected, keys);
  }
});

test('E alone never opens a wound or speeds him up', () => {
  const setup = arena(LAUGHING);
  const enemy = foe(setup, 90);
  chain(setup, 'EEEEEE');
  wait(setup, 2);
  assert.equal(WoundSystem.isOpen(enemy), false);
  assert.equal(setup.player.passive.stacks, 0);
  assert.equal(setup.player.temper.drops, 0);
});

test('clicks without a combo tire him until he finishes one with E, but not before the first upgrade', () => {
  for (const [path, expected] of [[[], 1], [LAUGHING, 0.6]]) {
    const setup = arena(path);
    const seen = hits(foe(setup, 90));
    chain(setup, 'LLLLLL');
    near(seen[3] / seen[0], expected, 'fourth swing', 0.02);
    if (path.length === 0) continue;
    setup.player.chain.finished(false);
    setup.player.chain.end();
    setup.player.passive.reset();
    chain(setup, 'L');
    near(seen.at(-1) / seen[0], 1, 'rested', 0.02);
  }
});

test('charging Drink in the middle of a combo never counts as dropping it', () => {
  const setup = arena(LAUGHING, { blood: 0.18 });
  foe(setup, 90);
  let drops = 0;
  setup.player.drop = () => { drops++; };
  chain(setup, 'LLE');
  hold(setup, 2.2);
  wait(setup, 1.6);
  assert.equal(drops, 0);
  assert.equal(setup.player.blood.share, 0);
});

test('letting go early spends only the blood of the level reached', () => {
  const setup = arena([], { blood: 0.18 });
  foe(setup, 120);
  hold(setup, 0.55);
  wait(setup, 1);
  near(setup.player.blood.share, 0.12, 'kept');
});

test('each cut that hits spills blood, a miss costs nothing', () => {
  const hit = arena(LAUGHING);
  foe(hit, 90);
  chain(hit, 'LLEE');
  near(hit.player.blood.share, BLOOD.cost * 2, 'spilled');
  near(share(hit), 1 - BLOOD.cost * 2, 'paid');
  const miss = arena(LAUGHING);
  chain(miss, 'LLEE');
  assert.equal(miss.player.blood.share, 0);
  assert.equal(share(miss), 1);
});

test('at low HP his cuts still fill the blood to the top, so Drain can be charged', () => {
  for (const hp of [0.3, 0.31, 0.34, 0.4, 0.46]) {
    const setup = arena(DEATH, { minors: 4 });
    foe(setup, 90);
    const { player } = setup;
    player.hp = player.maxHp * hp;
    for (let combo = 0; combo < 5 && !player.blood.full; combo++) chain(setup, 'LLEEE');
    assert.equal(player.blood.full, true, `${player.blood.filled} at ${hp}`);
    assert.equal(player.heavy.best, 3);
    assert.ok(player.hp / player.maxHp >= BLOOD.floor - 1e-9);
  }
});

test('his own cuts and bleeding never take him under the floor, and spill less there', () => {
  const setup = arena(DEATH);
  foe(setup, 90);
  setup.player.hp = setup.player.maxHp * BLOOD.floor;
  chain(setup, 'LLEE');
  near(share(setup), BLOOD.floor, 'floor');
  near(setup.player.blood.share, BLOOD.cost * 2 * BLOOD.drained, 'from the enemy');
  setup.player.ultimate.land(setup.game.clock, setup.state);
  wait(setup, 5);
  assert.ok(share(setup) >= BLOOD.floor - 1e-9);
});

test('Drink vanishes, hits many times, and drinks the blood back', () => {
  for (const [seconds, blood, expected] of [[0.55, 0.06, 3], [0.8, 0.12, 6], [1.05, 0.18, 9]]) {
    const setup = arena([], { blood });
    const { player } = setup;
    const enemy = foe(setup, 120);
    player.hp = player.maxHp * 0.5;
    const seen = hits(enemy);
    hold(setup, seconds);
    wait(setup, 1 / 60);
    assert.ok(player.drinking, 'gone');
    assert.equal(player.isInvincible(setup.game.clock), true);
    wait(setup, 1.4);
    assert.equal(player.drinking, null);
    assert.equal(seen.length, expected);
    near(player.blood.share, 0, 'emptied');
    assert.ok(share(setup) >= 0.5 + blood - 1e-6, `${share(setup)}`);
  }
});

test('a full Drink freezes the fight on his eye before he vanishes, the weaker ones do not', () => {
  for (const [seconds, blood, stares] of [[0.55, 0.06, false], [0.8, 0.12, false], [1.05, 0.18, true]]) {
    const setup = arena([], { blood });
    const { player, game, state } = setup;
    foe(setup, 120);
    hold(setup, seconds);
    wait(setup, 1 / 60);
    const { clock } = game;
    wait(setup, 0.1);
    assert.equal(player.drinking.waits, stares);
    assert.equal(game.clock === clock, stares);
    assert.equal(state.camera.zoom > 1.5, stares);
    wait(setup, 0.7);
    assert.equal(game.clock > clock, true);
  }
});

test('the signs follow a combo, name it, count it, and break when it is dropped', () => {
  const setup = arena(LAUGHING);
  foe(setup, 90);
  const { sign } = setup.player;
  const kinds = () => sign.marks.map(({ kind }) => kind);
  chain(setup, 'LEL');
  assert.deepEqual(kinds(), ['click', 'cut', 'click']);
  assert.equal(sign.word, null);
  chain(setup, 'EE');
  assert.deepEqual([sign.word.text, sign.word.count], ['Open Wound!', 1]);
  chain(setup, 'LLEEE');
  assert.deepEqual([sign.word.text, sign.word.count], ['Butchery!', 2]);
  chain(setup, 'LLE');
  wait(setup, 1);
  assert.equal(sign.word.text, 'Dropped');
});

test('plain swings never show signs or play the combo notes at the first class', () => {
  const setup = arena([]);
  foe(setup, 90);
  const heard = [];
  setup.state.sound = (name) => heard.push(name);
  chain(setup, 'LLLLLL');
  assert.equal(setup.player.sign.marks.length, 0);
  assert.ok(!heard.some((name) => /^combo|laugh/i.test(name)));
});

test('full blood shows on the marked enemy and leaves with the blood', () => {
  const setup = arena([], { blood: 0.12 });
  foe(setup, 120);
  const { lock, blood } = setup.player;
  wait(setup, 0.4);
  assert.ok(lock.full < 0.01);
  blood.set(0.18);
  wait(setup, 0.4);
  assert.ok(lock.full > 0.95);
  setup.game.render();
  blood.set(0);
  wait(setup, 0.4);
  assert.ok(lock.full < 0.05);
});

test('a dash or a hook keeps the combo open, waiting too long ends it', () => {
  const setup = arena(LAUGHING);
  foe(setup, 90);
  const cuts = watch(setup);
  click(setup);
  click(setup);
  dash(setup);
  wait(setup, 1.4);
  assert.equal(setup.player.chain.step, 'click2');
  slash(setup);
  assert.equal(cuts.at(-1), 'wound1');
  wait(setup, setup.player.attackConfig.restart + 0.1);
  assert.equal(setup.player.chain.open, false);
});

test('a perfect dodge or a hook skips the clicks', () => {
  const setup = arena(LAUGHING);
  foe(setup, 90);
  setup.player.chain.pay(setup.game.clock);
  const cuts = watch(setup);
  cut(setup);
  assert.deepEqual(cuts, ['wound1']);
});

test('a full Drink after a finished combo opens the way to the strongest combo from the third class on', () => {
  for (const [path, before, expected] of [[LAUGHING, 'LLEE', 'pounce'], [PSYCHO, 'EEE', 'pounce'], [PSYCHO, 'LLEE', 'butchery1']]) {
    const setup = arena(path, { blood: 0.18 });
    foe(setup, 120);
    chain(setup, before);
    hold(setup, 1.2);
    wait(setup, 1.7);
    const cuts = watch(setup);
    cut(setup);
    wait(setup, 0.1);
    assert.equal(cuts[0], expected);
  }
});

test('a wound takes 20% more from him and closes on time', () => {
  const setup = arena(LAUGHING);
  const enemy = foe(setup, 90);
  const amount = () => { const before = enemy.hp; hurt(setup, enemy); return before - enemy.hp; };
  const plain = amount();
  WoundSystem.open(enemy, setup.player.pathSkill.settings.lasts);
  near(amount() / plain, 1.2, 'wounded', 1e-3);
  enemy.time += setup.player.pathSkill.settings.lasts + 0.01;
  near(amount() / plain, 1, 'closed', 1e-3);
});

test('Scent comes with the second upgrade, and only then a wound stops healing', () => {
  for (const [path, stops] of [[LAUGHING, false], [PSYCHO, true], [DEATH, true]]) {
    const setup = arena(path);
    const enemy = foe(setup, 90);
    assert.equal(setup.player.scent !== null, stops);
    chain(setup, 'LLEE');
    assert.equal(WoundSystem.isOpen(enemy), true);
    enemy.hp = enemy.maxHp * 0.5;
    const again = {};
    WoundSystem.load(Object.assign(again, { time: 0 }), WoundSystem.save(enemy));
    assert.equal(WoundSystem.stopsHealing(again), stops, 'kept in the saved moment');
    enemy.regenerate(1);
    assert.equal(enemy.hp === enemy.maxHp * 0.5, stops);
    enemy.time += 20;
    enemy.regenerate(1);
    assert.ok(enemy.hp > enemy.maxHp * 0.5);
  }
});

test('an open wound can be seen from the first upgrade on', () => {
  for (const path of [LAUGHING, PSYCHO]) {
    const setup = arena(path);
    foe(setup, 90);
    chain(setup, 'LLEE');
    let gashes = 0;
    const ctx = new Proxy({}, { get: (_, key) => (key === 'fill' ? () => { gashes++; } : () => {}), set: () => true });
    setup.player.renderSigns(ctx, setup.game.clock, setup.state);
    assert.ok(gashes > 0);
  }
});

test('the wound combo opens a wound and the third cut hits hardest', () => {
  const setup = arena(LAUGHING);
  const enemy = foe(setup, 90);
  chain(setup, 'LLEE');
  assert.equal(WoundSystem.isOpen(enemy), true);
  assert.ok(setup.player.pathSkill.settings.lastCut > CHAIN_CUTS.butchery2.multiplier);
});

test('finished combos make him faster, a dropped one ends it', () => {
  const setup = arena(LAUGHING);
  foe(setup, 90);
  const { passive } = setup.player;
  chain(setup, 'LLEE');
  assert.equal(passive.stacks, 1);
  for (let i = 0; i < 4; i++) chain(setup, 'LLEEE');
  assert.equal(passive.stacks, 3);
  chain(setup, 'LLE');
  assert.equal(setup.player.chain.unfinished, true);
  wait(setup, 1.4);
  assert.equal(passive.stacks, 0);
});

test('enemies tremble until they are hit, and hitting one does not wake the others', () => {
  const setup = arena(PSYCHO);
  const [first, second] = [90, 160].map((x, index) => foe(setup, x, index * 120, { stays: false }));
  wait(setup, 2);
  assert.ok(first.cowering && second.cowering);
  assert.equal(share(setup), 1);
  hurt(setup, first);
  wait(setup, 0.5);
  assert.ok(first.provoked);
  assert.ok(!second.provoked && second.cowering);
});

test('a deadly hit takes the blood instead, once in 90 seconds outside', () => {
  const setup = arena(PSYCHO, { blood: 0.09 });
  const { player, game, state } = setup;
  const deadly = () => DamageSystem.deal(null, player, { clock: game.clock, flat: player.maxHp * 5, world: state });
  deadly();
  near(share(setup), 0.1, 'left');
  assert.equal(player.blood.share, 0);
  player.invincibleUntil = -Infinity;
  player.blood.set(0.18);
  assert.equal(player.notDoneYet.isReady(game.clock, state), false);
  assert.equal(player.notDoneYet.isReady(game.clock + 90, state), true);
  player.blood.set(0.02);
  assert.equal(player.notDoneYet.isReady(game.clock + 90, state), false);
});

test('not done yet works once in each boss fight', () => {
  const setup = arena(PSYCHO, { blood: 0.18 });
  const { player, game } = setup;
  const world = { boss: {}, sound() {} };
  player.notDoneYet.survive(1e9, game.clock, world);
  player.blood.set(0.18);
  assert.equal(player.notDoneYet.isReady(game.clock + 500, world), false);
  player.resetMotion();
  assert.equal(player.notDoneYet.isReady(game.clock, world), true);
});

test('the ultimate guards, bleeds and strengthens him, and hurts nobody', () => {
  const setup = arena(DEATH);
  const { player, game, state } = setup;
  const enemy = foe(setup, 90);
  const plain = player.passive.damageDealt(enemy);
  player.ultimate.land(game.clock, state);
  assert.equal(enemy.hp, enemy.maxHp);
  wait(setup, 1);
  near(player.ultimate.absorb(100, game.clock), 30, 'reduction');
  near(player.passive.damageDealt(enemy) / plain, 1.2, 'damage');
  assert.ok(player.blood.share > 0.015 && share(setup) < 0.985);
  wait(setup, 11.2);
  near(player.ultimate.absorb(100, game.clock), 100, 'over');
  near(player.passive.damageDealt(enemy) / plain, 1, 'back');
});

test('attacks reach farther while the ultimate lasts', () => {
  for (const [active, reached] of [[false, false], [true, true]]) {
    const setup = arena(DEATH);
    const { player, game, state } = setup;
    const enemy = foe(setup, player.radius + 185);
    enemy.radius = 1;
    player.startStep = () => {};
    if (active) player.ultimate.land(game.clock, state);
    click(setup);
    assert.equal(enemy.hp < enemy.maxHp, reached);
  }
});

test('the full scene plays 1st and 4th in a boss fight, and every 40 seconds outside', () => {
  const setup = arena(DEATH);
  const { ultimate } = setup.player;
  const boss = { boss: {} };
  const shown = [0, 1, 2, 3, 4].map((uses) => { ultimate.uses = uses; return ultimate.showsFull(0, boss); });
  assert.deepEqual(shown, [true, false, false, true, false]);
  const { clock } = setup.game;
  ultimate.sceneReadyAt = clock + 40;
  assert.equal(ultimate.showsFull(clock + 39, {}), false);
  assert.equal(ultimate.showsFull(clock + 40, {}), true);
  setup.player.lastCombatAt = clock;
  ultimate.update(1 / 60, clock + 4, setup.state);
  assert.equal(ultimate.showsFull(clock + 4, {}), false);
  ultimate.update(1 / 60, clock + 5.1, setup.state);
  assert.equal(ultimate.showsFull(clock + 5.1, {}), true);
});

test('red and gold stuns are half as long during Agony Divine, and full length again after it', () => {
  const setup = arena(DEATH);
  const { player, game, state } = setup;
  const stunned = (type, duration) => {
    player.applyStagger(game.clock, duration, { type, world: state });
    return player.staggeredUntil - game.clock;
  };
  near(stunned('red', 0.7), 0.7, 'red before');
  player.ultimate.land(game.clock);
  near(stunned('red', 0.7), 0.35, 'red during');
  near(stunned('gold', 1.4), 0.7, 'gold during');
  player.ultimate.until = game.clock;
  near(stunned('gold', 1.4), 1.4, 'gold after');
});

test('the cooldown runs from the moment he uses it', () => {
  const setup = arena(DEATH);
  const { player, game, state } = setup;
  foe(setup, 90);
  player.ultimate.charge = 1;
  assert.equal(player.ultimate.use(game.clock, state), true);
  near(player.ultimate.readyAt - game.clock, 24, 'cooldown');
  assert.ok(state.ultimateScene.duration >= 2);
});

test('the lock keeps its target until it dies, leaves or another is pointed at', () => {
  const setup = arena();
  const [first, second] = [foe(setup, 150), foe(setup, -250)];
  wait(setup, 0.1);
  const { lock } = setup.player;
  assert.equal(lock.target, first);
  first.x += 400;
  wait(setup, 0.1);
  assert.equal(lock.target, second);
  near(Math.abs(setup.player.aimAngle), Math.PI, 'faces it', 0.05);
  second.alive = false;
  wait(setup, 0.1);
  assert.notEqual(lock.target, second);
});

test('blood, scenes and the rest of his state survive a save', () => {
  const setup = arena(DEATH, { blood: 0.12 });
  const { player, game } = setup;
  player.ultimate.uses = 2;
  player.notDoneYet.readyAt = game.clock + 50;
  const saved = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, game.clock)));
  const other = arena(DEATH);
  SnapshotSystem.restorePlayer(other.player, saved, other.game.clock);
  near(other.player.blood.share, 0.12, 'blood');
  assert.equal(other.player.ultimate.uses, 2);
  near(other.player.notDoneYet.readyAt - other.game.clock, 50, 'rest', 1e-3);
});

test('red and gold hits wash one stack of blood away, blue hits two, and normal hits none', () => {
  for (const [type, left] of [['normal', 0.18], ['red', 0.12], ['gold', 0.12], ['blue', 0.06]]) {
    const setup = arena(LAUGHING, { blood: 0.18 });
    foe(setup, 90);
    click(setup);
    setup.player.onHurt(type, setup.game.clock, setup.state);
    near(setup.player.blood.share, left, type);
    assert.equal(setup.player.chain.open, type === 'normal' || type === 'blue');
  }
});

test('good combos please him in silence, a dropped one makes him swear, and the switch keeps it mild', () => {
  const setup = arena(LAUGHING);
  const { player, game, state } = setup;
  const heard = [];
  state.sound = (name) => { heard.push(name); };
  for (let i = 0; i < 4; i++) player.temper.onFinish(game.clock, state);
  assert.deepEqual(heard, []);
  assert.equal(player.temper.stage, TEMPER.stages);
  player.temper.onDrop(game.clock, state);
  assert.ok(player.temper.speech);
  assert.equal(player.temper.stage, 0);
  Comfort.toggleLanguage?.();
  const strong = Comfort.strongLanguage;
  for (const mood of Object.values(TEMPER.lines)) for (const { text, mild } of mood) assert.ok(!/fuck|bitch|shit/i.test(mild ?? text), text);
  if (!strong) Comfort.toggleLanguage?.();
});

test('every class and minor rank fights for a minute without an error', () => {
  for (const [path, minors] of [[[], 0], [LAUGHING, 2], [PSYCHO, 4], [DEATH, 4]]) {
    const setup = arena(path, { minors });
    for (let i = 0; i < 5; i++) foe(setup, 100 + i * 40, i * 30 - 60, { stays: false, hp: 1e9 });
    for (const keys of ['LLEE', 'LLEEE', 'LELLEEE', 'EEE', 'LEL', 'LLL']) {
      chain(setup, keys);
      setup.player.hp = setup.player.maxHp;
      setup.game.render();
    }
    assert.ok(setup.player.alive);
    assert.ok(Number.isFinite(setup.player.x + setup.player.blood.share + setup.player.hp));
  }
});

test('only DRAIN! breaks the ground, with one crack per cut that stays in its area and then fades', () => {
  for (const [blood, seconds, broken] of [[0.06, 0.5, false], [0.12, 0.7, false], [0.18, 1, true]]) {
    const setup = arena(DEATH, { blood });
    const { state, player } = setup;
    const enemy = foe(setup, 120);
    const names = [];
    const { sound } = state;
    state.sound = (name, ...rest) => { names.push(name); return sound.call(state, name, ...rest); };
    hold(setup, seconds);
    wait(setup, 1 / 60);
    const { drinking } = player;
    for (let left = 120; player.drinking && left > 0; left--) wait(setup, 1 / 60);
    const [scar, dust] = state.deathEffects.craters;
    assert.equal(Boolean(scar && dust), broken, `${blood} blood`);
    assert.equal(names.includes('drinkGround'), broken);
    if (!broken) continue;
    assert.equal(drinking.lines.length, 9);
    for (const point of drinking.lines.flat()) assert.ok(Math.hypot(point.x - enemy.x, point.y - enemy.y) < drinking.area * 1.12);
    wait(setup, 1);
    assert.equal(state.deathEffects.craters.length, 2);
    wait(setup, 2.5);
    assert.equal(state.deathEffects.craters.length, 0);
  }
});
