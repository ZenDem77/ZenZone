import test from 'node:test';
import assert from 'node:assert/strict';
import { StarGather } from '../cinematics/yori/StarGather.js';
import { until, fullPath } from './helpers/moonglass.mjs';
import { awake, frames, hitsOn, order, stand } from './helpers/pash.mjs';
import { answering, bladesOf, yoriFight } from './helpers/yori.mjs';
import { CLASSES } from '../data/classes.js';
import { SOUNDS, LOOPS } from '../data/sounds.js';
import { YORI } from '../data/yori/fight.js';
import { YORI_VOICES } from '../data/yori/sounds.js';
import { ThreadArt } from '../render/bosses/ThreadArt.js';
import { BladeStun } from '../entities/arena/BladeStun.js';
import { BladeShards } from '../effects/yori/BladeShards.js';
import { BladePath } from '../entities/yori/BladePath.js';
import { ArenaRoster } from '../systems/ArenaRoster.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const THROWS = ['straight', 'moon', 'anchor', 'crossing', 'roads'];
const landed = (fight) => {
  const hits = [];
  const { landHit } = fight.boss;
  fight.boss.landHit = (world, hit) => {
    hits.push(hit.moveId);
    landHit.call(fight.boss, world, hit);
  };
  return hits;
};

test('Yori is level 80 with four blades, and in the released game', () => {
  const { boss } = yoriFight();
  assert.equal(boss.level, 80);
  assert.equal(boss.stun.time, 10);
  assert.ok(boss.gauge instanceof BladeStun);
  assert.equal(boss.onBack, 4);
  assert.ok(ArenaRoster.shown(false).some(({ id }) => id === 'yori'));
  assert.ok(ArenaRoster.shown(true).some(({ id }) => id === 'yori'));
});

test('every move has a name and sounds that exist', () => {
  assert.ok(LOOPS[YORI_VOICES.presence]);
  Object.entries(YORI.moves).forEach(([id, { name }]) => {
    assert.ok(name.standard && name.simple, id);
    YORI_VOICES.moves[id].forEach((sound) => assert.ok(SOUNDS[sound], `${id} ${sound}`));
  });
});

for (const id of THROWS) {
  test(`${id}: blades go out red, come home gold and are caught again`, () => {
    const fight = yoriFight();
    const { game, boss } = fight;
    stand(fight, 300);
    fight.player.guardUntil = Infinity;
    if (id === 'crossing') boss.phase = 2;
    order(fight, id);
    const seen = new Map();
    const count = { crossing: 2, roads: 4 }[id] ?? 1;
    assert.ok(until(game, () => bladesOf(fight).length === count, 4));
    frames(fight, 8, () => bladesOf(fight).forEach((blade) => {
      const stages = seen.get(blade) ?? [];
      if (stages.at(-1)?.stage !== blade.stage) stages.push({ stage: blade.stage, type: blade.attackType, at: boss.time });
      seen.set(blade, stages);
    }));
    assert.equal(seen.size, count);
    for (const stages of seen.values()) {
      assert.deepEqual(stages.slice(-3).map(({ stage }) => stage), ['stuck', 'tight', 'home']);
 
       stages.filter(({ stage }) => stage === 'out').forEach(({ type }) => assert.equal(type, 'red'));
      stages.slice(-2).forEach(({ type }) => assert.equal(type, 'gold'));
      assert.ok(stages.at(-1).at - stages.at(-2).at >= 0.58, 'the thread is tight long enough');
    }
    assert.equal(bladesOf(fight).length, 0);
    assert.equal(boss.onBack, 4);
  });
}

test('a blade coming home never leaves the path its thread showed', () => {
  for (const phase of [1, 2]) {
    const fight = yoriFight();
    fight.boss.phase = phase;
    stand(fight, 300);
    order(fight, 'straight');
    until(fight.game, () => bladesOf(fight)[0]?.stage === 'tight', 5);
    const [blade] = bladesOf(fight);
    const shown = blade.path;
    assert.ok(Number.isFinite(shown.reach(fight.player, blade.radius)), 'it runs through the player');
    fight.player.x += 220;
    until(fight.game, () => blade.stage === 'home', 2);
    frames(fight, 0.3, () => blade.alive && assert.equal(blade.path, shown));
  }
});

test('a small step avoids the red blade, but not the big gold star on its way home', () => {
  const play = (move) => {
    const fight = yoriFight();
    stand(fight, 260);
    const hits = landed(fight);
    order(fight, 'straight');
    frames(fight, 5, () => move(fight));
    return hits.length;
  };
  assert.equal(play(() => {}), 2);
  assert.equal(play((fight) => {
    const [blade] = bladesOf(fight);
    if (blade?.stage === 'poised') fight.player.x += 4;
  }), 1);
});

test('a blade opens into a big star before it flies home', () => {
  assert.equal(YORI.blade.starRadius, 98);
  for (const id of THROWS) {
    const fight = yoriFight();
    const { boss, player } = fight;
    boss.phase = id === 'crossing' ? 2 : 1;
    player.guardUntil = Infinity;
    stand(fight, 260);
    order(fight, id);
    const opened = new Map();
    frames(fight, 8, () => bladesOf(fight).forEach((blade) => {
      assert.equal(blade.radius, blade.coming ? YORI.blade.starRadius : YORI.blade.radius, id);
      if (blade.stage === 'tight') opened.set(blade, blade.opened);
      if (blade.leaving || blade.stage === 'stuck') assert.equal(blade.opened, 0, id);
    }));
    assert.ok(opened.size > 0);
    opened.forEach((share) => assert.ok(share > 0.9, `${id}: ${share}`));
  }
});

test('walking away from a gold blade after a moment is too slow', () => {
  for (const side of [-1, 1]) {
    const fight = yoriFight();
    const { player, game } = fight;
    stand(fight, 260);
    order(fight, 'anchor');
    until(game, () => bladesOf(fight)[0]?.stage === 'tight', 5);
    player.guardUntil = -Infinity;
    const hits = hitsOn(player);
    const { angle } = bladesOf(fight)[0].path.at(0);
    frames(fight, 2, (index) => {
      if (index < 15) return;
      player.x -= Math.sin(angle) * side * (player.moveSpeed(game.clock) / 60);
      player.y += Math.cos(angle) * side * (player.moveSpeed(game.clock) / 60);
    });
    assert.equal(hits.length, 1);
  }
});

test('every class breaks a blade by answering it on the way home', () => CLASSES.forEach((classDef) => {
  const fight = yoriFight({ classId: classDef.id, path: fullPath(classDef) });
  const { boss, player, game } = fight;
  stand(fight, 260);
  order(fight, 'straight');
  until(game, () => bladesOf(fight)[0]?.stage === 'tight', 5);
  const answer = answering(fight, { every: false });
  const hits = hitsOn(player);
  frames(fight, 2.5, answer);
  assert.equal(boss.gauge.broken, 1, classDef.id);
  assert.equal(boss.onBack, 3, classDef.id);
  assert.equal(hits.length, 0, classDef.id);
}));

test('answering Four Roads Home four times stuns him for 10s with nothing left in the air', () => {
  const fight = yoriFight();
  const { boss, game, player } = fight;
  stand(fight, 200);
  player.guardUntil = game.clock + 3;
  order(fight, 'roads');
  const answer = answering(fight);
  frames(fight, 3);
  for (let index = 0; index < 360 && !boss.collapsed; index++) {
    answer();
    game.update();
  }
  assert.ok(boss.collapsed);
  assert.equal(boss.collapseTime, 10);
  assert.equal(bladesOf(fight).length, 0);
  boss.brain.restUntil = Infinity;
  frames(fight, 11.5);
  assert.ok(!boss.collapsed);
  assert.equal(boss.onBack, 4);
});

test('Reach breaks the blade in his hand', () => {
  const fight = yoriFight();
  stand(fight, 190);
  order(fight, 'reach');
  frames(fight, 1.5, answering(fight, { every: false }));
  assert.equal(fight.boss.gauge.broken, 1);
});

test('enough damage breaks a blade too, but not damage during a stun', () => {
  const fight = yoriFight();
  const { boss, player, game, state } = fight;
  const hurt = (share) => DamageSystem.deal(player, boss, { flat: boss.maxHp * share, clock: game.clock, world: state });
  frames(fight, 0.1);
  hurt(0.16);
  frames(fight, 0.1);
  assert.equal(boss.gauge.broken, 1);
  boss.collapse(state);
  hurt(0.1);
  boss.brain.restUntil = Infinity;
  frames(fight, 11.5);
  assert.equal(boss.gauge.broken, 0);
});

test('Mending gives one blade back, and breaking it costs him another', () => {
  for (const broken of [false, true]) {
    const fight = yoriFight();
    const { boss, state, game } = fight;
    stand(fight, 200);
    boss.gauge.add('blade', boss.time);
    boss.gauge.add('blade', boss.time);
    frames(fight, 0.1);
    order(fight, 'surge');
    frames(fight, 0.5);
    if (broken) boss.struck('ultimate', game.clock, state);
    frames(fight, 1.6);
    assert.equal(boss.gauge.broken, broken ? 3 : 1);
  }
});

const ultimate = (options = {}) => {
  const fight = yoriFight(options);
  const { boss } = fight;
  stand(fight, 200);
  boss.hp = boss.maxHp * 0.75;
  return fight;
};
const inFlight = ({ game, boss }) => until(game, () => boss.star?.stage === 'flying', 9);

test('his ultimate comes at 75% and at 25%, and his HP waits there until he has thrown it', () => {
  const fight = ultimate();
  const { boss, state, player, game } = fight;
  const hurt = () => DamageSystem.deal(player, boss, { flat: boss.maxHp, clock: game.clock, world: state });
  const share = () => Math.round((boss.hp / boss.maxHp) * 1000) / 1000;
  boss.hp = boss.maxHp;
  player.guardUntil = Infinity;
  for (const [index, at] of [0.75, 0.25].entries()) {
    hurt();
    assert.equal(share(), at);
    until(game, () => boss.star?.stage === 'growing', 9);
    hurt();
    assert.equal(share(), at);
    assert.ok(inFlight(fight));
    assert.equal(boss.starsDone, index + 1);
    assert.equal(boss.phase, 2);
    frames(fight, 3);
    assert.equal(boss.star, null);
    assert.notEqual(boss.state, 'busy');
    boss.brain.restUntil = Infinity;
    frames(fight, 3);
    assert.equal(boss.star, null);
  }
  hurt();
  assert.ok(!boss.alive);
});

test('reaching 75% or 25% during a stun wakes him at once for his ultimate', () => {
  for (const done of [0, 1]) {
    const fight = yoriFight();
    const { boss, player, state, game } = fight;
    stand(fight, 200);
    boss.starsDone = done;
    boss.collapse(state);
    frames(fight, 2);
    assert.ok(boss.collapsed);
    DamageSystem.deal(player, boss, { flat: boss.maxHp, clock: game.clock, world: state });
    frames(fight, 0.1);
    assert.ok(!boss.collapsed && !boss.stun.active && !player.beyondHarm);
    assert.equal(boss.vulnerableBonus, 0);
    assert.equal(boss.script?.name, 'star');
    player.guardUntil = Infinity;
    assert.ok(inFlight(fight));
    assert.equal(boss.starsDone, done + 1);
  }
});

const refusals = ({ state }) => state.damageNumbers.numbers.filter(({ text }) => text === 'Immune!').length;
const pressQ = (fight, watch = () => {}) => {
  const { game, player } = fight;
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
  frames(fight, 0.05);
  until(game, () => {
    watch();
    return !fight.state.ultimateScene;
  }, 20);
  return player.ultimate;
};
const armed = (classDef, share) => {
  const fight = yoriFight({ classId: classDef.id, path: fullPath(classDef) });
  const { boss, player, game, state } = fight;
  stand(fight, 130);
  player.guardUntil = Infinity;
  Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
  Object.assign(game.input.mouse, state.camera.worldToScreen(boss));
  frames(fight, 0.1);
  boss.hp = boss.maxHp * share;
  return fight;
};

test('every hit at 75% and 25% says Immune! until he has thrown the star', () => {
  const fight = ultimate();
  const { boss, player, state, game } = fight;
  const hit = () => CombatSystem.resolveHit(player, boss, { attackType: 'normal', clock: game.clock, world: state });
  player.guardUntil = Infinity;
  hit();
  assert.equal(refusals(fight), 1);
  until(game, () => boss.star?.stage === 'growing', 9);
  state.damageNumbers.clear();
  hit();
  assert.equal(refusals(fight), 1);
  assert.equal(boss.hp, boss.maxHp * 0.75);
  assert.ok(inFlight(fight));
  state.damageNumbers.clear();
  assert.ok(hit().amount > 0);
  assert.equal(refusals(fight), 0);
});

test('no class can waste its ultimate on him while he is immune', () => CLASSES.forEach((classDef) => {
  const fight = armed(classDef, 0.75);
  const { ultimate: skill } = fight.player;
  const { game, player, state } = fight;
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
  frames(fight, 0.05);
  assert.ok(!state.ultimateScene || state.ultimateScene instanceof StarGather, classDef.id);
  assert.ok(!player.domain, classDef.id);
  assert.ok(skill.charge >= 1, classDef.id);
  assert.ok(refusals(fight) >= 1, classDef.id);
}));

test('an ultimate that brings him to 75% or below ends normally, and his own comes right after', () => CLASSES.filter(({ id }) => id !== 'dagger').forEach((classDef) => {
  const fight = armed(classDef, 0.7501);
  const { boss, game, player, state } = fight;
  const skill = pressQ(fight);
  assert.ok(skill.charge < 1, classDef.id);
  DamageSystem.deal(player, boss, { flat: boss.maxHp, clock: game.clock, world: state });
  frames(fight, 0.3);
  assert.equal(boss.script?.name, 'star', classDef.id);
  assert.ok(boss.hp <= boss.maxHp * 0.75 && boss.hp >= boss.maxHp * 0.25, classDef.id);
}));

test('the Assassin finishes the whole place when his HP stops, and Last Link still works', () => {
  const fight = armed(CLASSES.find(({ id }) => id === 'dagger'), 0.76);
  const { boss, game, player, state } = fight;
  const skill = pressQ(fight);
  assert.ok(player.domain);
  DamageSystem.deal(player, boss, { flat: boss.maxHp * 0.1, clock: game.clock, world: state });
  assert.ok(Math.abs(boss.hp / boss.maxHp - 0.66) < 1e-6);
  frames(fight, 2);
  assert.ok(player.domain && boss.held, 'the place stays open');
  assert.equal(boss.script, null);
  state.damageNumbers.clear();
  player.current.set(1);
  frames(fight, 0.05);
  assert.ok(skill.last.isReady(game.clock));
  const before = boss.hp;
  pressQ(fight);
  assert.ok(!player.domain);
  assert.ok(boss.hp < before - 1, 'Last Link still hurts him');
  frames(fight, 0.3);
  assert.equal(boss.script?.name, 'star');
});

test('a running ultimate pushes him past one mark, never past the next, and cannot kill him before his last star', () => {
  for (const [done, from, least] of [[0, 0.76, 0.25], [1, 0.26, 0.01]]) {
    const fight = ultimate();
    const { boss, player, state, game } = fight;
    const deal = (attackType) => DamageSystem.deal(player, boss, { attackType, flat: boss.maxHp, clock: game.clock, world: state });
    Object.assign(boss, { starsDone: done, hp: boss.maxHp * from });
    deal('ultimate');
    assert.ok(boss.alive && Math.abs(boss.hp / boss.maxHp - least) < 1e-6);
    state.damageNumbers.clear();
    assert.equal(deal('normal'), 0);
    assert.equal(refusals(fight), 1);
    player.guardUntil = Infinity;
    until(game, () => boss.star?.stage === 'growing', 9);
    assert.equal(deal('ultimate'), 0);
    assert.ok(inFlight(fight));
    assert.equal(boss.starsDone, done + 1);
  }
});

test('pushed down to 25% he throws his second star soon after the first', () => {
  const fight = ultimate();
  const { boss, player, game } = fight;
  boss.hp = boss.maxHp * 0.25;
  player.guardUntil = Infinity;
  assert.ok(until(game, () => boss.starsDone === 2, 24));
  frames(fight, 3);
  assert.equal(boss.star, null);
  assert.notEqual(boss.state, 'busy');
});

test('left alone, the place of the Assassin runs its full time before his ultimate starts', () => {
  const fight = armed(CLASSES.find(({ id }) => id === 'dagger'), 0.76);
  const { boss, game, player, state } = fight;
  const skill = pressQ(fight);
  const { until: end } = skill.domain;
  DamageSystem.deal(player, boss, { flat: boss.maxHp, clock: game.clock, world: state });
  until(game, () => !player.domain, 30);
  assert.ok(game.clock >= end - 0.05);
  frames(fight, 0.3);
  assert.equal(boss.script?.name, 'star');
});

test('a stun that is due together with his ultimate gives way to it', () => {
  const fight = ultimate();
  const { boss } = fight;
  Array.from({ length: 4 }, () => boss.gauge.add('blade', boss.time));
  frames(fight, 0.1);
  assert.ok(!boss.collapsed);
  assert.equal(boss.script?.name, 'star');
  assert.equal(boss.gauge.left, 4);
});

test('the giant shuriken arrives after 0.9s from any distance and hits once for three hits', () => {
  for (const [x, y] of [[0, 30], [300, 100], [-420, -380]]) {
    const fight = ultimate();
    const { player, state, boss } = fight;
    Object.assign(player, { x: state.map.center.x + x, y: state.map.center.y + y });
    assert.ok(inFlight(fight));
    const start = boss.time;
    const hits = hitsOn(player);
    until(fight.game, () => hits.length > 0, 2);
    assert.ok(Math.abs(boss.time - start - 0.9) < 0.05, `${boss.time - start}`);
    frames(fight, 2);
    assert.equal(hits.length, 1);
    assert.ok(Math.abs(hits[0].amount - Math.min(player.maxHp - 1, 3 * DamageSystem.calculate(boss, player, 'normal'))) < 2);
    assert.ok(player.alive);
  }
});

test('it covers the whole floor, so walking away never helps', () => {
  for (const side of [-1, 1]) {
    const fight = ultimate();
    assert.ok(inFlight(fight));
    const hits = hitsOn(fight.player);
    frames(fight, 1.8, () => {
      fight.player.x += side * 7;
      fight.state.map.resolveCircle(fight.player);
    });
    assert.equal(hits.length, 1);
  }
});

test('every class can send it back, which stuns him for 12s', () => CLASSES.forEach((classDef) => {
  const fight = ultimate({ classId: classDef.id, path: fullPath(classDef) });
  const { boss, player, game } = fight;
  const hits = hitsOn(player);
  assert.ok(inFlight(fight), classDef.id);
  const answer = answering(fight, { every: false });
  for (let index = 0; index < 420 && !boss.collapsed; index++) {
    answer();
    game.update();
  }
  assert.ok(boss.collapsed, classDef.id);
  assert.equal(boss.collapseTime, 12);
 
   assert.equal(hits.length, 0, classDef.id);
  assert.equal(boss.star, null);
}));

test('dying while the last star flies wins the fight and takes the star away', () => {
  const fight = ultimate();
  const { boss, player, state, game } = fight;
  boss.starsDone = 1;
  boss.hp = boss.maxHp * 0.25;
  assert.ok(inFlight(fight));
  DamageSystem.deal(player, boss, { flat: boss.maxHp * 2, clock: game.clock, world: state });
  frames(fight, 0.2);
  assert.ok(!boss.alive);
  assert.equal(state.projectiles.length, 0);
  assert.ok(player.alive);
});

test('he stands still while a blade is away, and walks otherwise', () => {
  const fight = yoriFight();
  const { boss } = fight;
  stand(fight, 420);
  order(fight, 'straight');
  until(fight.game, () => bladesOf(fight).length > 0, 2);
  const { x, y } = boss;
  frames(fight, 1.5);
  assert.deepEqual([boss.x, boss.y], [x, y]);
});

test('normal attacks stay rare and every throw can be answered in a long fight', () => {
  const fight = yoriFight();
  const { boss, player } = fight;
  player.guardUntil = Infinity;
  delete boss.brain.rest;
  awake(fight);
  const used = [];
  const { perform } = boss;
  boss.perform = (id, ...rest) => {
    used.push({ id, at: boss.time });
    perform.call(boss, id, ...rest);
  };
  stand(fight, 260);
  frames(fight, 100, (index) => {
    if (index === 3000) boss.hp = boss.maxHp * 0.49;
  });
  const rare = used.filter(({ id }) => ['cut', 'needles'].includes(id));
  rare.slice(1).forEach(({ at }, index) => assert.ok(at - rare[index].at >= 19.9));
  assert.ok(rare.length <= 5, `${rare.length}`);
  assert.ok(used.length > 20, `${used.length}`);
  assert.ok(new Set(used.map(({ id }) => id)).size >= 6, [...new Set(used.map(({ id }) => id))].join());
});

test('a path keeps its ends and stays on the floor', () => {
  const { state } = yoriFight();
  const { map } = state;
  const from = { x: map.center.x - 600, y: map.center.y };
  const to = { x: map.center.x + 100, y: map.center.y + 50 };
  const path = BladePath.through(from, { x: map.center.x, y: map.center.y + 600 }, to, map);
  assert.ok(Math.hypot(path.at(path.length).x - to.x, path.at(path.length).y - to.y) < 12);
  path.points.forEach((point) => assert.ok(map.reach(point) <= map.floor));
});

test('he can be drawn in every state', () => {
  const fight = yoriFight();
  const { game, state, boss } = fight;
  stand(fight, 260);
  fight.player.guardUntil = Infinity;
  for (const id of Object.keys(YORI.moves).filter((name) => name !== 'star')) {
    boss.state = 'chasing';
    boss.script = null;
    state.projectiles = [];
    order(fight, id);
    frames(fight, 3, (index) => index % 12 === 0 && state.render(game.ctx));
  }
  const last = ultimate();
  frames(last, 4, (index) => index % 12 === 0 && last.state.render(last.game.ctx));
  last.boss.collapse(last.state);
  frames(last, 1, (index) => index % 12 === 0 && last.state.render(last.game.ctx));
});

test('held by the Assassin he lets go of every blade, and fights on afterwards', () => {
  for (const id of ['straight', 'anchor', 'roads']) {
    const fight = yoriFight();
    const { boss, state, game } = fight;
    const holder = {};
    stand(fight, 260);
    order(fight, id);
    frames(fight, 1.1);
    boss.pin(holder, game.clock, state);
    const hits = hitsOn(fight.player);
    frames(fight, 3);
    assert.equal(hits.length, 0, id);
    assert.equal(bladesOf(fight).length, 0, id);
    assert.equal(boss.onBack, 4, id);
    boss.unpin(holder);
    frames(fight, 0.5);
    assert.equal(boss.state, 'chasing', id);
  }
});

test('held while the giant shuriken grows or flies, he is never stuck', () => {
  for (const stage of ['growing', 'flying']) {
    const fight = ultimate();
    const { boss, state, game, player } = fight;
    player.guardUntil = Infinity;
    until(game, () => boss.star?.stage === stage, 9);
    const holder = {};
    boss.pin(holder, game.clock, state);
    frames(fight, 1);
    boss.unpin(holder);
    boss.brain.restUntil = Infinity;
    frames(fight, 14);
    assert.equal(boss.starsDone, 1, stage);
    assert.equal(boss.star, null, stage);
    assert.notEqual(boss.state, 'busy', stage);
  }
});

test('his back, hands and the air never show more blades than he has', () => {
  const fight = yoriFight();
  const { boss, state } = fight;
  const most = () => boss.stowed + boss.inHand.length + bladesOf(fight).length + boss.falling;
  fight.player.guardUntil = Infinity;
  for (const id of [...THROWS, 'reach', 'cut']) {
    boss.state = 'chasing';
    boss.script = null;
    state.projectiles = [];
    stand(fight, 260);
    order(fight, id);
    frames(fight, 4, () => assert.ok(most() <= boss.gauge.left, `${id}: ${most()}`));
  }
  assert.equal(boss.stowed, 4);
  boss.collapse(state);
  assert.equal(boss.stowed, 0);
});

test('a blade that comes home is caught with a sound', () => {
  const fight = yoriFight();
  const { state, boss, player } = fight;
  const heard = [];
  const { sound } = state;
  state.sound = (name, ...rest) => {
    heard.push(name);
    return sound.call(state, name, ...rest);
  };
  stand(fight, 260);
  player.guardUntil = Infinity;
  order(fight, 'straight');
  frames(fight, 4);
  assert.equal(heard.filter((name) => name === 'yoriCatch').length, 1);
  assert.ok(boss.caughtAt > 0);
});

test('his mask is whole, cracks at the first ultimate and loses one half after the second', () => {
  const fight = ultimate();
  const { game, state, boss } = fight;
  fight.player.guardUntil = Infinity;
  const looks = [boss.maskLook];
  until(game, () => {
    if (boss.maskLook !== looks.at(-1)) looks.push(boss.maskLook);
    if (boss.starsDone === 1 && !boss.star) boss.hp = Math.min(boss.hp, boss.maxHp * 0.25);
    return looks.length === 3;
  }, 30);
  assert.deepEqual(looks, ['whole', 'cracked', 'half']);
  frames(fight, 0.1, () => state.render(game.ctx));
});

test('he greets with a blade that lands in his hand, and skipping leaves four on his back', () => {
  const { game, state } = yoriFight({ intro: true });
  state.fight({ intro: true });
  const boss = state.foe;
  for (let index = 0; index < 50; index++) state.updateCinematic(1 / 60);
  assert.deepEqual([boss.stowed, boss.inHand.length], [3, 1]);
  state.render(game.ctx);
  state.intro.skip();
  state.updateCinematic(1 / 60);
  assert.deepEqual([boss.stowed, boss.inHand.length], [4, 0]);
});

test('beaten, he catches one last blade and sinks away', () => {
  for (const id of [null, 'straight', 'anchor', 'roads']) {
    const fight = yoriFight();
    const { game, state, boss } = fight;
    fight.player.guardUntil = Infinity;
    stand(fight, 260);
    boss.starsDone = 2;
    if (id) order(fight, id);
    frames(fight, 1);
    boss.hp = 0;
    boss.alive = false;
    state.enemies = [];
    state.win();
    assert.equal(state.farewell.boss, boss);
    until(game, () => {
      state.render(game.ctx);
      return !state.farewell.alive;
    }, 5);
    assert.equal(state.farewell.alive, false);
    assert.equal(boss.arrival.share, 1);
  }
});

test('a broken blade bursts once: where it was stopped, or on him when damage breaks it', () => {
  const fight = yoriFight();
  const { state, boss } = fight;
  const bursts = [];
  const { add } = state.effects;
  state.effects.add = (effect, ...rest) => {
    if (effect instanceof BladeShards) bursts.push({ x: effect.x, y: effect.y });
    return add.call(state.effects, effect, ...rest);
  };
  stand(fight, 400);
  const stopped = { x: boss.x + 300, y: boss.y };
  boss.breakBlade(stopped, state);
  frames(fight, 0.1);
  assert.deepEqual(bursts, [stopped]);
  boss.gauge.add('blade', boss.time);
  frames(fight, 0.1);
  assert.equal(bursts.length, 2);
  assert.ok(Math.hypot(bursts[1].x - boss.x, bursts[1].y - boss.y) < boss.radius);
});

test('of several blades coming home the later ones are dimmer, but bright at least 0.6s before they arrive', () => {
  for (const id of ['crossing', 'roads']) {
    const fight = yoriFight();
    const { boss, player } = fight;
    boss.phase = 2;
    boss.starsDone = 2;
    player.guardUntil = Infinity;
    stand(fight, 260);
    order(fight, id);
    let dim = 0;
    frames(fight, 8, () => boss.blades.filter(({ coming, canHit }) => coming && canHit).forEach((blade) => {
      const share = ThreadArt.later(blade);
      const reach = blade.timeToReach(player);
      assert.ok(share >= 0.4);
      if (share < 1) dim++;
      if (reach <= 0.6) assert.ok(share > 0.99, `${id}: ${reach} ${share}`);
    }));
    assert.ok(dim > 0, id);
  }
});

test('the floor goes dark only for Four Roads Home and is light again afterwards', () => {
  const fight = yoriFight();
  const { boss, player } = fight;
  player.guardUntil = Infinity;
  stand(fight, 260);
  order(fight, 'roads');
  frames(fight, 1);
  assert.equal(boss.night, 1);
  until(fight.game, () => boss.state === 'chasing', 10);
  frames(fight, 0.5);
  assert.equal(boss.night, 0);
});

test('he never has more than four blades, also while one is falling', () => {
  const fight = yoriFight();
  const { boss, game, state } = fight;
  boss.perform('straight', 0, state);
  boss.throwStraight(state);
  boss.perform('anchor', 0, state);
  boss.throwAnchor(state);
  game.update();
  assert.equal(boss.falling, 1);
  for (let blade = 0; blade < 3; blade++) boss.gauge.add('blade', boss.time);
  game.update();
  game.update();
  assert.equal(boss.gauge.broken, 3);
  assert.equal(boss.falling + bladesOf(fight).filter(({ alive }) => alive).length + boss.onBack, 1);
  boss.hp = boss.leastHp;
  boss.gauge.add('blade', boss.time);
  game.update();
  game.update();
  assert.equal(boss.falling, 0);
});
