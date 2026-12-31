import test from 'node:test';
import assert from 'node:assert/strict';
import { DAGGER_FIGURES } from '../data/dagger/figure.js';
import { ENEMY_PROFILES } from '../data/enemies.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { bossRoom } from './helpers/bossRoom.mjs';
import { run } from './helpers/headless.mjs';
import { lakeVisit, placeFromShore, wake } from './helpers/kiyo.mjs';
import { pashFight } from './helpers/pash.mjs';
import { recorder } from './helpers/recorder.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { STEPS, arena, dash, foe, grows, guard, lost, near, strike, turnBetween, wait } from './helpers/dagger.mjs';

const TICK = 1 / 60;
const PATH = STEPS.shadowbound;
const shadowbound = (options) => arena(PATH, options);
const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const decoy = ({ game, state, player }, x, y) => {
  player.passive.send(game.clock, state, { force: true });
  const [clone] = player.passive.clones;
  Object.assign(clone, { x, y, walk() {}, strike() {} });
  player.passive.clones = [clone];
  return clone;
};

const alive = (setup, x, y = 0, tier = 'elite') => {
  const enemy = foe(setup, x, y, { tier, stays: false });
  Object.assign(enemy, { recoil() {}, angle: angleTo(enemy, setup.player) });
  return enemy;
};

const guarded = (setup) => {
  const enemy = setup.state.enemies[0];
  guard(setup, 0.3);
  strike(setup, enemy, 'gold');
};

const untilOver = ({ game }, enemy, most = 4) => {
  for (let left = most * 60; ['windup', 'busy'].includes(enemy.state) && left > 0; left--) run(game, TICK);
};

const aims = (enemy, state, who, name = '') => assert.ok(enemy.quarry(state) === who, `${name}: aims at someone else`);

const hurtBy = (player) => {
  const hits = [];
  player.takeDamage = (amount) => hits.push(amount);
  return hits;
};

test('a parry sends a clone, at most every 10s', () => {
  const setup = shadowbound();
  const { player } = setup;
  foe(setup, 120);
  guarded(setup);
  assert.equal(player.passive.clones.length, 1);
  wait(setup, 4.1);
  assert.equal(player.passive.clones.length, 0, 'it stays 4s');
  guarded(setup);
  assert.equal(player.passive.clones.length, 0, 'too early for the next');
  wait(setup, 6);
  guarded(setup);
  assert.equal(player.passive.clones.length, 1, 'after 10s there is a new one');
});

test('a dodge sends a clone too, also from a normal attack', () => {
  for (const type of ['normal', 'red', 'gold']) {
    const setup = shadowbound();
    const enemy = foe(setup, 120);
    dash(setup);
    strike(setup, enemy, type);
    assert.equal(setup.player.passive.clones.length, 1, type);
  }
  const early = arena();
  const enemy = foe(early, 120);
  dash(early);
  strike(early, enemy, 'red');
  assert.equal(early.player.passive, null, 'not before level 20');
});

test('the clone deals 0.2 every 0.5s, 1.6 in all, and nothing to others', () => {
  const setup = shadowbound();
  const enemy = foe(setup, 100);
  const other = foe(setup, 100, 70);
  wait(setup, TICK);
  setup.player.passive.send(setup.game.clock, setup.state);
  const early = grows(setup, enemy, () => wait(setup, 0.45));
  assert.ok(near(early, 0, 1e-4), `${early}`);
  assert.ok(near(grows(setup, enemy, () => wait(setup, 0.1)), 0.2, 1e-4));
  wait(setup, 4);
  assert.ok(near(lost(setup, enemy), 1.6, 1e-3), `${lost(setup, enemy)}`);
  assert.equal(lost(setup, other), 0);
});

test('the clone walks to its enemy, and to the next when that one is gone', () => {
  const setup = shadowbound();
  const enemy = foe(setup, 330);
  wait(setup, TICK);
  setup.player.passive.send(setup.game.clock, setup.state);
  const [clone] = setup.player.passive.clones;
  wait(setup, 1.4);
  assert.ok(apart(clone, enemy) < enemy.radius + clone.radius + 20, `${apart(clone, enemy)}`);
  assert.ok(apart(clone, setup.player) > 150);
  const next = foe(setup, 330, 260);
  enemy.alive = false;
  wait(setup, 1.2);
  assert.ok(apart(clone, next) < next.radius + clone.radius + 20, `${apart(clone, next)}`);
});

for (const style of ['lunge', 'slash', 'projectile']) {
  test(`enemies aim at the clone and the player is not hit: ${style}`, () => {
    const setup = shadowbound();
    const { player, state } = setup;
    const hits = hurtBy(player);
    const gap = style === 'projectile' ? 240 : 110;
    const enemy = alive(setup, gap);
    const clone = decoy(setup, player.x + gap, player.y + 200);
    Object.assign(enemy, { y: player.y + 200 - gap });
    wait(setup, TICK);
    aims(enemy, state, clone);
    enemy.forceAttack(state, 'normal', style);
    untilOver(setup, enemy);
    assert.ok(turnBetween(enemy.angle, angleTo(enemy, clone)) < 12, `${style} ${turnBetween(enemy.angle, angleTo(enemy, clone))}`);
    wait(setup, 0.6);
    assert.equal(hits.length, 0, style);
  });

  test(`standing in the attack on the clone is a hit: ${style}`, () => {
    const setup = shadowbound();
    const { player, state } = setup;
    const hits = hurtBy(player);
    const enemy = alive(setup, 110);
    decoy(setup, player.x + 4, player.y);
    enemy.forceAttack(state, 'normal', style);
    for (let left = 150; hits.length === 0 && left > 0; left--) wait(setup, TICK);
    assert.ok(hits.length > 0, style);
  });
}

test('an attack that has begun keeps its aim when a clone appears', () => {
  const setup = shadowbound();
  const { player, state } = setup;
  const enemy = alive(setup, 120);
  enemy.forceAttack(state, 'normal', 'slash');
  wait(setup, 0.1);
  assert.equal(enemy.state, 'windup');
  const clone = decoy(setup, player.x + 120, player.y + 200);
  wait(setup, 0.1);
  aims(enemy, state, player);
  assert.ok(turnBetween(enemy.angle, angleTo(enemy, player)) < 5);
  untilOver(setup, enemy);
  aims(enemy, state, clone, 'the next one goes to the clone');
});

test('an attack on the clone still lands there after the clone is gone', () => {
  const setup = shadowbound();
  const { player, state, game } = setup;
  const hits = hurtBy(player);
  const enemy = alive(setup, 120);
  const clone = decoy(setup, player.x + 120, player.y + 160);
  const place = { x: clone.x, y: clone.y };
  wait(setup, 0.3);
  enemy.forceAttack(state, 'normal', 'slash');
  wait(setup, 0.1);
  player.passive.until = game.clock;
  enemy.applyStagger = () => {};
  wait(setup, 0.05);
  assert.equal(player.passive.clones.length, 0);
  untilOver(setup, enemy);
  assert.ok(turnBetween(enemy.angle, angleTo(enemy, place)) < 8, `${turnBetween(enemy.angle, angleTo(enemy, place))}`);
  assert.equal(hits.length, 0);
  wait(setup, TICK);
  aims(enemy, state, player);
});

test('nobody jumps when the target changes', () => {
  for (const tier of ['common', 'elite', 'legend']) {
    const setup = shadowbound();
    const { player, state } = setup;
    const enemy = alive(setup, 300, 0, tier);
    enemy.applyStagger = () => {};
    wait(setup, 0.5);
    const most = ENEMY_PROFILES[tier].turnRate * TICK + 0.01;
    let angle = enemy.angle;
    let place = { x: enemy.x, y: enemy.y };
    const watch = (seconds, when) => {
      for (let left = seconds * 60; left > 0; left--) {
        wait(setup, TICK);
        const { x, y } = enemy.brain.playerVelocity();
        assert.ok(Math.hypot(x, y) < 400, `${tier} ${when}: sees a speed of ${Math.hypot(x, y)}`);
        if (enemy.state === 'chasing') {
          assert.ok(turnBetween(angle, enemy.angle) <= most, `${tier} ${when}: turns ${turnBetween(angle, enemy.angle)}`);
          assert.ok(apart(enemy, place) < 8, `${tier} ${when}: moves ${apart(enemy, place)}`);
        }
        angle = enemy.angle;
        place = { x: enemy.x, y: enemy.y };
      }
    };
    player.passive.send(setup.game.clock, state);
    Object.assign(player.passive.clones[0], { x: player.x, y: player.y + 260 });
    watch(3.9, 'with the clone');
    watch(1.5, 'when it goes');
    assert.equal(player.passive.clones.length, 0);
  }
});

test('vanishing stuns within 140 px for 1s, the same enemy again only after 10s', () => {
  const setup = shadowbound();
  const { player, state, game } = setup;
  const close = foe(setup, 100);
  const far = foe(setup, 100, 260);
  const vanish = () => {
    close.state = 'chasing';
    decoy(setup, close.x + 60, close.y);
    player.passive.until = game.clock;
    wait(setup, TICK);
    assert.equal(player.passive.clones.length, 0);
    return close.state;
  };
  assert.equal(vanish(), 'staggered');
  assert.ok(near(close.staggerDuration, 1));
  assert.equal(far.state, 'chasing');
  wait(setup, 5);
  assert.equal(vanish(), 'chasing', 'too soon');
  wait(setup, 5.1);
  assert.equal(vanish(), 'staggered');
  assert.equal(state.enemies.length, 2);
});

test('the vanishing clone holds Zen for the full second', () => {
  for (const difficulty of [1, 2, 3]) {
    const room = zenRoom(difficulty, { classId: 'dagger', path: PATH, level: 60 });
    const { game, player, boss } = room;
    boss.dormantUntil = -Infinity;
    decoy(room, boss.x + boss.radius + 40, boss.y);
    player.passive.until = game.clock;
    run(game, TICK);
    assert.equal(boss.state, 'staggered', `Zen ${difficulty}`);
    assert.ok(near(boss.staggerDuration, 1), `Zen ${difficulty}: ${boss.staggerDuration}`);
  }
});

test('two clones leave together with one stun', () => {
  const setup = shadowbound({ minors: 1 });
  const { player, state, game } = setup;
  const enemy = foe(setup, 100);
  let stuns = 0;
  enemy.applyStagger = () => { stuns++; };
  wait(setup, TICK);
  player.passive.send(game.clock, state);
  assert.equal(player.passive.clones.length, 2);
  wait(setup, 1);
  const [one, two] = player.passive.clones;
  assert.ok(apart(one, two) > 60, 'they stand on two sides');
  wait(setup, 3.1);
  assert.equal(player.passive.clones.length, 0);
  assert.equal(stuns, 1);
  assert.ok(near(lost(setup, enemy), 3.2, 1e-3), `${lost(setup, enemy)}`);
});

test('only enemies within 420 px fall for it, the nearest clone first', () => {
  const setup = shadowbound({ minors: 1 });
  const { player, state, game } = setup;
  const enemy = foe(setup, 500);
  player.passive.send(game.clock, state, { force: true });
  const [one, two] = player.passive.clones;
  Object.assign(one, { x: enemy.x + 421, y: enemy.y });
  Object.assign(two, { x: enemy.x - 430, y: enemy.y });
  aims(enemy, state, player);
  one.x = enemy.x + 300;
  two.x = enemy.x - 200;
  aims(enemy, state, two);
});

const BOSS_MOVES = {
  matt: ['swipe', 'sweep', 'stomp', 'seeds'],
  qyrie: ['cut', 'crescent', 'spin'],
  terence: ['stab', 'shards', 'breath', 'glacier'],
  frank: ['cleave', 'blades', 'flares', 'lance'],
};

for (const [id, moves] of Object.entries(BOSS_MOVES)) {
  test(`${id} falls for the clone`, () => {
    for (const moveId of moves) {
      const room = bossRoom(id, { rank: 'S', classId: 'dagger' });
      const { player, state, boss, game } = room;
      player.setPath(PATH);
      const { center } = state.map;
      Object.assign(boss, { x: center.x, y: center.y, dormantUntil: -Infinity, state: 'chasing', angle: 0 });
      boss.brain.restUntil = Infinity;
      Object.assign(player, { x: center.x - 330, y: center.y });
      const hits = hurtBy(player);
      const clone = decoy(room, center.x + 60, center.y + 170);
      player.passive.until = Infinity;
      run(game, 0.5);
      boss.perform(moveId, 0, state);
      untilOver(room, boss);
      assert.ok(turnBetween(boss.angle, angleTo(boss, clone)) < 25, `${moveId}: ${turnBetween(boss.angle, angleTo(boss, clone))}`);
      if (moveId !== 'blades') assert.equal(hits.length, 0, moveId);
    }
  });
}

test('where bosses dig, appear and drop ice goes to the clone too', () => {
  const begin = (id, moveId) => {
    const room = bossRoom(id, { rank: 'S', classId: 'dagger' });
    const { player, state, boss, game } = room;
    player.setPath(PATH);
    const { center } = state.map;
    Object.assign(boss, { x: center.x, y: center.y, dormantUntil: -Infinity, state: 'chasing' });
    boss.brain.restUntil = Infinity;
    Object.assign(player, { x: center.x - 260, y: center.y });
    const clone = decoy(room, center.x + 60, center.y + 170);
    player.passive.until = Infinity;
    run(game, 0.2);
    boss.perform(moveId, 0, state);
    return { ...room, clone, until: (done) => { for (let left = 300; !done() && left > 0; left--) run(game, TICK); } };
  };
  const frank = begin('frank', 'dive');
  frank.until(() => frank.boss.moveId === 'erupt');
  assert.ok(apart(frank.boss, frank.clone) < 60, `Frank digs to ${apart(frank.boss, frank.clone)}`);
  const qyrie = begin('qyrie', 'split');
  qyrie.until(() => qyrie.boss.twins.length > 0);
  const spots = [qyrie.boss, ...qyrie.boss.twins];
  const middle = { x: spots.reduce((sum, { x }) => sum + x, 0) / spots.length, y: spots.reduce((sum, { y }) => sum + y, 0) / spots.length };
  assert.ok(apart(middle, qyrie.clone) < apart(middle, qyrie.player), 'Qyrie appears around the clone');
  const terence = begin('terence', 'icicles');
  terence.until(() => terence.boss.hazards.length > 0);
  assert.ok(apart(terence.boss.hazards[0], terence.clone) < 1, 'the first icicle falls on the clone');
});

test('Master Pash falls for it', () => {
  const start = (moveId) => {
    const fight = pashFight({ classId: 'dagger', path: PATH });
    const { boss, player, state, game } = fight;
    const { center } = state.map;
    Object.assign(boss, { x: center.x, y: center.y, angle: 0 });
    Object.assign(player, { x: center.x - 220, y: center.y });
    const clone = decoy(fight, center.x + 60, center.y + 190);
    player.passive.until = Infinity;
    run(game, 0.6);
    boss.brain.combo = null;
    boss.perform(moveId, 0, state);
    for (let left = 240; boss.state === 'windup' && left > 0; left--) run(game, TICK);
    return { ...fight, clone };
  };
  for (const moveId of ['long', 'mountain', 'twins', 'step']) {
    const { boss, clone } = start(moveId);
    assert.ok(turnBetween(boss.angle, angleTo(boss, clone)) < 15, `${moveId}: ${turnBetween(boss.angle, angleTo(boss, clone))}`);
  }
  for (const moveId of ['palm', 'rising']) {
    const { boss, clone } = start(moveId);
    assert.ok(apart(boss.hazards[0], clone) < 1, moveId);
  }
  const hands = start('hands');
  const fists = hands.state.projectiles;
  assert.equal(fists.length, 2);
  assert.ok(apart({ x: (fists[0].x + fists[1].x) / 2, y: (fists[0].y + fists[1].y) / 2 }, hands.clone) < 2, 'the hands close on the clone');
});

test('Kiyo falls for it on the shore', () => {
  for (const moveId of ['strike', 'flick', 'coil', 'dragUnder']) {
    const visit = wake(lakeVisit({ classId: 'dagger', path: PATH }));
    const { state, player, game, lake } = visit;
    const boss = state.lair.head;
    boss.brain.restUntil = Infinity;
    placeFromShore(visit, 60);
    run(game, 1);
    const angle = Math.PI + 0.5;
    const reach = lake.radiusAt(angle) + 40;
    const clone = decoy(visit, lake.x + Math.cos(angle) * reach, lake.y + Math.sin(angle) * reach);
    player.passive.until = Infinity;
    boss.state = 'chasing';
    boss.perform(moveId, 0, state);
    run(game, TICK * 2);
    aims(boss, state, clone, moveId);
    if (moveId !== 'strike') assert.ok(apart(boss.mark, clone) < apart(boss.mark, player), `${moveId}: the mark is ${apart(boss.mark, clone)} from the clone and ${apart(boss.mark, player)} from the player`);
    else {
      untilOver(visit, boss);
      assert.ok(turnBetween(boss.angle, angleTo(boss, clone)) < turnBetween(boss.angle, angleTo(boss, player)), moveId);
    }
  }
});

const zen = () => {
  const room = zenRoom(3, { classId: 'dagger', path: PATH });
  const { boss, player, state, game } = room;
  Object.assign(boss, { dormantUntil: -Infinity, state: 'chasing' });
  boss.brain.restUntil = Infinity;
  Object.assign(player, { x: boss.x - 160, y: boss.y });
  const clone = decoy(room, boss.x + 60, boss.y + 170);
  player.passive.until = Infinity;
  run(game, 0.3);
  return { ...room, clone };
};

test('Zen falls for it with normal, red and gold attacks', () => {
  for (const moveId of ['lunge', 'slash', 'shots', 'redLunge', 'redSlash', 'gold']) {
    const room = zen();
    room.boss.perform(moveId, 0, room.state);
    untilOver(room, room.boss);
    const aim = room.boss.lastSlash?.angle ?? room.boss.angle;
    assert.ok(turnBetween(aim, angleTo(room.boss, room.clone)) < 25, `${moveId}: ${turnBetween(aim, angleTo(room.boss, room.clone))}`);
  }
});

test('blue attacks, the six Apex skills, Worldfall and raiders ignore it', () => {
  for (const moveId of ['grasp', 'chain', 'rally', 'swap', 'friends', 'surge']) {
    const room = zen();
    room.boss.perform(moveId, 0, room.state);
    run(room.game, TICK);
    aims(room.boss, room.state, room.player, moveId);
  }
  const room = zen();
  aims(room.boss, room.state, room.clone);
  Object.defineProperty(room.boss.ultimate, 'casting', { get: () => true });
  aims(room.boss, room.state, room.player, 'Worldfall');
  const setup = shadowbound();
  const enemy = foe(setup, 200);
  const clone = decoy(setup, enemy.x, enemy.y + 100);
  aims(enemy, setup.state, clone);
  enemy.attackType = 'blue';
  aims(enemy, setup.state, setup.player, 'a blue attack');
  enemy.attackType = 'normal';
  enemy.hunts = true;
  aims(enemy, setup.state, setup.player, 'a raider');
  enemy.hunts = false;
  for (const state of ['idle', 'returning']) {
    enemy.state = state;
    aims(enemy, setup.state, setup.player, state);
  }
});

test('Old Friends, called by Zen, ignore it too', () => {
  const room = zen();
  const { boss, state, game, player } = room;
  boss.perform('friends', 0, state);
  for (let left = 240; !boss.skills.friends.echo && left > 0; left--) run(game, TICK);
  aims(boss.skills.friends.echo.friend, state, player);
});

test('a digger comes up where the clone is', () => {
  const setup = shadowbound();
  const { player, state, game } = setup;
  const enemy = DungeonSpawner.create('burrower', { x: player.x + 250, y: player.y }, 60, game.run);
  state.enemies.push(enemy);
  const clone = decoy(setup, player.x + 250, player.y + 260);
  player.passive.until = Infinity;
  enemy.attackStyle = 'burrow';
  enemy.beginWindup();
  for (let left = 300; enemy.state !== 'windup' && left > 0; left--) wait(setup, TICK);
  assert.ok(apart(enemy, clone) < 80, `${apart(enemy, clone)}`);
});

test('whoever plays another class is always the target', () => {
  for (const id of ['matt', 'qyrie', 'terence', 'frank']) {
    const { game, state, player, boss } = bossRoom(id, { rank: 'S' });
    for (let left = 600; left > 0; left--) {
      player.hp = player.maxHp;
      run(game, TICK);
      aims(boss, state, player);
    }
  }
});

test('clones are gone at once when the player dies, hides in a village or lays the weapon down', () => {
  const ways = {
    dies: ({ player, game, state }) => { player.hp = 0; player.passive.update(game.clock, state); },
    hides: ({ player, game, state }) => { player.sheltered = true; player.passive.update(game.clock, state); },
    leaves: ({ player }) => player.resetMotion(),
    'lays it down': ({ player }) => player.setPath([]),
  };
  for (const [name, act] of Object.entries(ways)) {
    const setup = shadowbound();
    const enemy = foe(setup, 100);
    const clone = decoy(setup, enemy.x + 50, enemy.y);
    const { passive } = setup.player;
    act(setup);
    assert.equal(passive.clones.length, 0, name);
    assert.equal(clone.alive, false, name);
    assert.equal(enemy.state, 'chasing', `${name}: no stun`);
  }
});

test('clones are saved with their time and their rest', () => {
  const setup = shadowbound({ minors: 1 });
  const { player, game, state } = setup;
  foe(setup, 100);
  player.passive.send(game.clock, state);
  wait(setup, 1.5);
  const saved = JSON.parse(JSON.stringify(player.saveOwn(game.clock)));
  const later = shadowbound({ minors: 1 });
  later.player.restoreOwn(saved, later.game.clock);
  const { passive } = later.player;
  assert.equal(passive.clones.length, 2);
  assert.ok(near(passive.until - later.game.clock, 2.5, 0.02), `${passive.until - later.game.clock}`);
  assert.ok(near(passive.readyAt - later.game.clock, 8.5, 0.02));
  wait(later, 2.6);
  assert.equal(passive.clones.length, 0);
  for (const broken of [null, {}, { shadow: { left: 'x', rest: -4, places: 3 } }, { shadow: { left: 2, places: [{ x: 'a' }, null] } }]) {
    const other = shadowbound();
    other.player.restoreOwn(broken, other.game.clock);
    assert.equal(other.player.passive.clones.length, 0);
  }
});

const heard = ({ game }) => {
  const names = [];
  game.audio.play = (name) => { names.push(name); };
  return names;
};

test('the clone cannot be mistaken for the player', () => {
  for (const path of [PATH, STEPS.umbra]) {
    const setup = shadowbound();
    const { player, game, state } = setup;
    player.setPath(path);
    player.current.set(1);
    foe(setup, 120);
    player.passive.send(game.clock, state);
    wait(setup, 0.6);
    const clone = recorder();
    player.renderBeasts(clone, game.clock);
    assert.ok(clone.seen.count > 0, 'it is drawn');
    assert.ok(clone.seen.most < 0.9, 'it is see-through');
    const { head, blade, hair } = DAGGER_FIGURES[player.path.at(-1)];
    for (const color of [head.eye, head.skin, '#ffffff', blade.edge, blade.steel, hair.full]) assert.ok(!clone.seen.fills.has(color), `${color} belongs to the player`);
    assert.equal(clone.seen.round.length, 0, 'nothing closed is drawn around it');
  }
});

test('the clone moves, cuts and turns like someone who fights', () => {
  const setup = shadowbound();
  const { player, game, state } = setup;
  const enemy = foe(setup, 200);
  player.passive.send(game.clock, state);
  const [clone] = player.passive.clones;
  const poses = new Set();
  let widest = 0;
  for (let tick = 0; tick < 200; tick++) {
    wait(setup, TICK);
    const pose = clone.body.motion.shown(game.clock);
    poses.add(clone.body.motion.action?.id ?? 'none');
    widest = Math.max(widest, pose.rightX);
  }
  assert.ok(poses.has('left') && poses.has('right') && poses.has('none'), [...poses].join());
  assert.ok(turnBetween(clone.body.motion.facing, angleTo(clone, enemy)) < 30);
  assert.ok(widest > 25, 'the arm reaches out');
});

test('the cut of the clone is seen when it hits', () => {
  const setup = shadowbound();
  const { player, game, state } = setup;
  const enemy = foe(setup, 60);
  player.passive.send(game.clock, state);
  const [clone] = player.passive.clones;
  const cuts = [];
  const add = state.effects.add.bind(state.effects);
  state.effects.add = (effect) => { if (effect.long) cuts.push(game.clock); return add(effect); };
  let before = enemy.hp;
  for (let tick = 0; tick < 120; tick++) {
    wait(setup, TICK);
    if (enemy.hp < before) assert.equal(cuts.at(-1), clone.struckAt, 'a hit without a cut');
    before = enemy.hp;
  }
  assert.equal(cuts.length, 3);
});

test('the clone is drawn below enemies and warnings', () => {
  const setup = shadowbound();
  const { player, game, state } = setup;
  const enemy = foe(setup, 120);
  player.passive.send(game.clock, state);
  const order = [];
  const { passive } = player;
  const { renderClones } = passive;
  passive.renderClones = (...rest) => { order.push('clone'); renderClones.apply(passive, rest); };
  const { renderEnemy } = state;
  state.renderEnemy = (...rest) => { order.push('enemy'); renderEnemy.apply(state, rest); };
  enemy.render = () => {};
  wait(setup, 0.1);
  order.length = 0;
  game.render();
  assert.deepEqual(order, ['clone', 'enemy']);
});

test('warnings for the clone point at the clone', () => {
  for (const type of ['normal', 'red', 'gold']) {
    const setup = shadowbound();
    const enemy = alive(setup, 200);
    const clone = decoy(setup, enemy.x, enemy.y + 130);
    run(setup.game, 0.4);
    assert.ok(enemy.forceAttack(setup.state, type, 'slash'));
    while (enemy.time < enemy.hitAt - 0.05) run(setup.game, TICK);
    assert.equal(enemy.state, 'windup', type);
    assert.ok(turnBetween(enemy.angle, angleTo(enemy, clone)) < 20, `${type}: ${turnBetween(enemy.angle, angleTo(enemy, clone))}`);
  }
});

test('the gold slow motion of Zen starts for the player, not for the clone', () => {
  const close = zenRoom(3, { classId: 'dagger', path: PATH });
  Object.assign(close.boss, { dormantUntil: -Infinity, state: 'chasing' });
  close.boss.brain.restUntil = Infinity;
  Object.assign(close.player, { x: close.boss.x - 160, y: close.boss.y });
  run(close.game, 0.3);
  close.boss.perform('gold', 0, close.state);
  run(close.game, 0.3);
  assert.equal(close.state.focus.active, true, 'the player is in danger');
  const room = zen();
  Object.assign(room.clone, { x: room.boss.x - (room.player.x - room.boss.x), y: room.boss.y - (room.player.y - room.boss.y) });
  room.boss.angle = angleTo(room.boss, room.clone);
  room.boss.perform('gold', 0, room.state);
  for (let left = 60; left > 0; left--) {
    run(room.game, TICK);
    assert.equal(room.state.focus.active, false);
  }
});

test('coming, cutting and going are heard, each at its moment', () => {
  const setup = shadowbound();
  const { player, game, state } = setup;
  foe(setup, 60);
  const names = heard(setup);
  player.passive.send(game.clock, state);
  assert.deepEqual(names, ['cloneRise']);
  wait(setup, 3.9);
  assert.equal(names.filter((name) => name === 'cloneCut').length, 7);
  assert.ok(!names.includes('cloneGone'));
  wait(setup, 0.2);
  assert.equal(names.filter((name) => name === 'cloneGone').length, 1);
  const twins = shadowbound({ minors: 1 });
  const both = heard(twins);
  foe(twins, 60);
  twins.player.passive.send(twins.game.clock, twins.state);
  wait(twins, 4.1);
  for (const once of ['cloneRise', 'cloneGone']) assert.equal(both.filter((name) => name === once).length, 1, `${once} for both together`);
});

test('an icon shows how long the clone rests', () => {
  const setup = shadowbound();
  const { player, game, state } = setup;
  const { passive } = player;
  assert.equal(passive.status(game.clock), null);
  passive.send(game.clock, state);
  assert.equal(passive.status(game.clock).id, 'secondShadow');
  wait(setup, 4.1);
  assert.equal(passive.status(game.clock).id, 'secondShadowRests');
  wait(setup, 6);
  assert.equal(passive.status(game.clock), null);
});
