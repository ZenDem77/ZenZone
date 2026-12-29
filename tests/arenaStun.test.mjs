import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { arenaFight, fullPath, stunned, until } from './helpers/moonglass.mjs';
import { click, slash } from './helpers/reaper.mjs';
import { ARENA_STUN } from '../data/arena.js';
import { CLASSES, getClass } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { BarStun } from '../entities/arena/BarStun.js';
import { MomentStun } from '../entities/arena/MomentStun.js';
import { BreakGauge } from '../entities/dungeon/BreakGauge.js';
import { Projectile } from '../entities/Projectile.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';

const watcher = (dodges = 0, defends = 0) => ({ counters: { dodges: { red: dodges, gold: 0 }, defends } });
const steps = (game, count, each) => {
  for (let index = 0; index < count; index++) {
    run(game, 1 / 60);
    each(index);
  }
};
const shot = (owner, hits, { x, y }) => new Projectile({ x, y, angle: 0, speed: 1, radius: 5, lifetime: 20, owner, hits, color: '#fff' });

test('normal hits fill the arena bar a little and never the dungeon bar', () => {
  const dungeon = new BreakGauge();
  dungeon.add('normal', 1);
  assert.deepEqual([dungeon.value, dungeon.gainedAt], [0, -Infinity]);
  const bar = new BarStun({ gains: { normal: 0.01 } });
  bar.add('normal', 1);
  bar.add('parry', 2);
  assert.ok(Math.abs(bar.value - 0.21) < 1e-9);
});

test('a normal hit right before a dodge does not swallow the dodge', () => {
  const bar = new BarStun({ gains: { normal: 0.01 } });
  bar.watch(watcher(), 1);
  bar.add('normal', 1.1);
  bar.watch(watcher(1), 1.2);
  assert.ok(Math.abs(bar.value - 0.12) < 1e-9);
});

test('moments fire once each, even when one hit passes two', () => {
  const method = new MomentStun({ at: [0.75, 0.5, 0.25] });
  method.watchBoss({ hp: 80, maxHp: 100 });
  assert.equal(method.full, false);
  method.watchBoss({ hp: 40, maxHp: 100 });
  assert.equal(method.full, true);
  method.reset();
  method.watchBoss({ hp: 40, maxHp: 100 });
  assert.equal(method.full, false);
  method.watchBoss({ hp: 25, maxHp: 100 });
  assert.equal(method.full, true);
});

test('a moment passed during a stun waits a little after it', () => {
  const method = new MomentStun({ at: [0.75, 0.5], rest: 4 });
  method.watch(watcher(), 0);
  method.watchBoss({ hp: 75, maxHp: 100 });
  method.watch(watcher(), 5);
  assert.equal(method.full, true);
  method.reset();
  method.seen = null;
  method.watch(watcher(), 11);
  method.watchBoss({ hp: 45, maxHp: 100 });
  assert.equal(method.full, false);
  method.watch(watcher(), 15.1);
  assert.equal(method.full, true);
});

test('each boss gets the method and the time of its own file', () => {
  const matt = arenaFight({ id: 'matt' }).state.foe;
  const frank = arenaFight({ id: 'frank' }).state.foe;
  assert.ok(matt.gauge instanceof BarStun);
  assert.ok(frank.gauge instanceof MomentStun);
  assert.deepEqual([matt.stun.time, frank.stun.time], [12, 6]);
  assert.deepEqual(frank.gauge.marks, [0.75, 0.5, 0.25]);
});

test('Frank falls when his HP reaches a mark', () => {
  const { game, state, player } = arenaFight({ id: 'frank' });
  const boss = state.foe;
  player.guardUntil = Infinity;
  run(game, ARENA_STUN.rest + 1.5);
  boss.hp = boss.maxHp * 0.74;
  assert.ok(until(game, () => boss.collapsed, 8));
});

test('nothing hurts or moves the player during a stun', () => {
  const { game, state, player, boss } = stunned({ id: 'matt' });
  const { hp, x, y } = player;
  for (const attackType of ['normal', 'red', 'gold', 'blue']) {
    const { outcome } = CombatSystem.resolveHit(boss, player, { attackType, clock: game.clock, world: state });
    assert.equal(outcome, 'ignored', attackType);
  }
  assert.equal(DamageSystem.deal(boss, player, { clock: game.clock, world: state }), 0);
  run(game, 11.9);
  assert.deepEqual([player.hp, player.x, player.y], [hp, x, y]);
  assert.equal(boss.collapsed, true);
  run(game, 0.2);
  assert.equal(boss.collapsed, false);
  assert.equal(player.beyondHarm, false);
});

test('a stun that begins at a bad moment cleans everything up', () => {
  const { game, state, player, boss } = stunned({ prepare: (setup) => {
    const { state: world, player: victim, boss: foe } = setup;
    world.projectiles.push(shot(foe, 'player', victim), shot(victim, 'enemies', { x: 0, y: 0 }));
    foe.hazards.push({ landed: true, alive: true, update() {}, render() {} }, { landed: false, alive: true, update() {}, render() {} });
    victim.poison.add(setup.game.clock);
    victim.seize({ grips: true, onStruggle() {} });
    victim.applyStagger(setup.game.clock, 3, { world });
    victim.startForcedMove(setup.game.clock, { x: 1, y: 0 }, CONFIG.combat.knockback, { knockback: true, launched: true, impact: { addScrapePoint() {}, end() {} }, nextDustAt: Infinity });
  } });
  assert.deepEqual(state.projectiles.map(({ hits }) => hits), ['enemies']);
  assert.equal(boss.hazards.length, 0);
  assert.equal(player.captor, null);
  assert.equal(player.poison.doses, 0);
  assert.equal(player.isStaggered(game.clock), false);
  const { hp } = player;
  run(game, 1);
  assert.equal(player.hp, hp);
});

test('E and the ultimate work during a stun, and the ultimate takes no time from it', () => {
  const { game, state, player, stun } = stunned({ path: fullPath(getClass('melee')) });
  const { skills } = player.counters;
  press(game, 'KeyE');
  run(game, 0.6);
  assert.equal(player.counters.skills, skills + 1);
  player.nextAttackAt = -Infinity;
  Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
  const { left } = stun;
  assert.equal(player.ultimate.use(game.clock, state), true);
  assert.ok(until(game, () => !state.cinematic, 30));
  assert.ok(Math.abs(left - stun.left) < 0.05, `${left} to ${stun.left}`);
});

test('the second phase waits for the end of the stun', () => {
  const { game, player, boss } = stunned({ id: 'matt' });
  boss.hp = boss.maxHp * 0.4;
  run(game, 11);
  assert.equal(boss.phase, 1);
  run(game, 1.5);
  assert.equal(boss.phase, 2);
  assert.equal(player.beyondHarm, false);
});

test('a boss can die in its stun', () => {
  const { game, state, player, boss } = stunned();
  DamageSystem.deal(player, boss, { clock: game.clock, flat: 500, world: state });
  DamageSystem.deal(player, boss, { clock: game.clock, flat: boss.hp + 1, world: state });
  run(game, 0.1);
  assert.equal(state.ending.result.won, true);
  assert.equal(player.beyondHarm, false);
  assert.ok(game.run.arena.record('matt').stun > 500);
});

test('after a stun the boss starts nothing for 1.5s', () => {
  const { game, player, boss } = stunned();
  assert.ok(until(game, () => !boss.collapsed, 14));
  steps(game, Math.floor((ARENA_STUN.wait - 0.05) * 60), () => assert.ok(!['windup', 'busy'].includes(boss.state), boss.state));
  assert.ok(player.alive);
});

test('the end pushes the player back softly', () => {
  const { game, player, boss } = stunned({ at: 90 });
  const { hp } = player;
  const gap = () => Math.hypot(player.x - boss.x, player.y - boss.y);
  const before = gap();
  assert.ok(until(game, () => !boss.collapsed, 14));
  boss.update = () => {};
  run(game, 0.6);
  assert.ok(Math.abs(gap() - before - ARENA_STUN.push.distance) < 3, `${before} to ${gap()}`);
  assert.equal(player.hp, hp);
});

test('the boss falls in open ground and stays there', () => {
  const { game, state, player, boss } = arenaFight();
  const foe = state.foe;
  const { center, floor } = state.map;
  Object.assign(foe, { x: center.x + floor - foe.radius, y: center.y, dormantUntil: -Infinity });
  Object.assign(player, { x: center.x, y: center.y });
  foe.collapse(state);
  run(game, 0.8);
  assert.equal(boss, undefined);
  assert.ok(state.map.reach(foe) <= floor - ARENA_STUN.open + 0.01);
  const { x, y } = foe;
  foe.applyKnockback({ x: 1, y: 0 }, { distance: 200, duration: 0.2, easePower: 2 });
  run(game, 0.5);
  assert.deepEqual([foe.x, foe.y], [x, y]);
});

test('dungeon bosses still fall for 4s and protect nobody', () => {
  const { game, state, player } = arenaFight();
  const boss = DungeonSpawner.create('matt', { ...state.map.center }, 75, game.run);
  state.enemies = [boss];
  boss.collapse(state);
  assert.ok(Math.abs(boss.collapseEndsAt - boss.time - 4) < 1e-9);
  assert.equal(player.beyondHarm, false);
  assert.ok(DamageSystem.deal(boss, player, { clock: game.clock, world: state }) > 0);
});

test('Again and Leave end the safety', () => {
  const first = stunned();
  first.state.fight({ intro: false });
  assert.equal(first.player.beyondHarm, false);
  const second = stunned();
  second.state.leave();
  assert.equal(second.player.beyondHarm, false);
});

for (const classDef of CLASSES) {
  test(`${classDef.id}: E is ready when the stun starts`, () => {
    const { game, player } = stunned({ classId: classDef.id, path: fullPath(classDef), prepare: ({ game: { clock }, player: fighter }) => { fighter.pathSkill.readyAt = clock + 30; } });
    assert.equal(player.pathSkill.isReady(game.clock), true);
  });
}

const skillNow = ({ pathSkill, chain }, clock) => ({
  uses: pathSkill?.extraUses(clock) ?? null,
  status: pathSkill?.status(clock) ?? null,
  buff: pathSkill?.saveBuff(clock) ?? null,
  route: chain?.routeAt(clock) ?? null,
  clicks: chain?.clicks ?? null,
});

for (const classDef of CLASSES) {
  for (const path of classDef.paths.flatMap((branch) => ClassSystem.fullPaths(branch, 3))) {
    for (const id of ['matt', 'frank']) {
      test(`${path.at(-1)}: breaking ${id}'s blue attack with normal hits never changes the E skill`, () => {
        const { game, state, player } = arenaFight({ classId: classDef.id, path, id });
        const boss = state.foe;
        boss.dormantUntil = -Infinity;
        Object.assign(boss, state.map.center);
        Object.assign(player, { x: boss.x, y: boss.y + 300 });
        if (id === 'matt') boss.gauge.value = 0.8;
        else boss.hp = boss.maxHp * 0.751;
        run(game, 1 / 60);
        boss.gauge.openAt = -Infinity;
        boss.perform('surge', 0, state);
        player.chain?.click(game.clock);
        const before = skillNow(player, game.clock);
        while (boss.surge) CombatSystem.resolveHit(player, boss, { attackType: 'normal', clock: game.clock, world: state });
        run(game, 0.1);
        assert.equal(boss.collapsed, true);
        assert.deepEqual(skillNow(player, game.clock), before);
        assert.equal(player.pathSkill?.isReady(game.clock) ?? true, true);
      });
    }
  }
}

test('a Flicker on a stunned boss gives the second cut and both extra uses', () => {
  const { game, state, player } = stunned({ classId: 'katana', path: fullPath(getClass('katana')) });
  const skill = player.pathSkill;
  let cuts = 0;
  const { strikePath } = skill;
  skill.strikePath = (...parameters) => { cuts++; return strikePath.apply(skill, parameters); };
  assert.equal(skill.extraUses(game.clock), null);
  assert.equal(skill.use(game.clock, state, { x: 0, y: 0 }), true);
  assert.ok(until(game, () => skill.extraUses(game.clock) !== null, 4));
  assert.equal(cuts, 2);
  assert.equal(skill.extraUses(game.clock).left, 2);
});

test('extra uses the Ronin earned before the stun stay', () => {
  const { game, player } = stunned({ classId: 'katana', path: fullPath(getClass('katana')), prepare: ({ game: { clock }, player: fighter }) => fighter.pathSkill.openChain(3, 1, clock) });
  assert.equal(player.pathSkill.extraUses(game.clock).left, 1);
});

test('a Payback the Reaper earned before the stun stays', () => {
  const { game, player } = stunned({ classId: 'scythe', path: fullPath(getClass('scythe')), prepare: ({ game: { clock }, player: fighter }) => fighter.chain.pay(clock) });
  assert.equal(player.chain.routeAt(game.clock), 'wound');
});

test('a combo in full swing gets up to 1s more, and only then', () => {
  const lasts = (midCombo) => {
    const { game, player, boss } = stunned();
    let time = 0;
    player.midCombo = () => midCombo(time);
    while (boss.collapsed && time < 15) {
      run(game, 1 / 60);
      time += 1 / 60;
    }
    return time;
  };
  const plain = lasts(() => false);
  assert.ok(Math.abs(plain - 12) < 0.05, `${plain}`);
  assert.ok(Math.abs(lasts(() => true) - 13) < 0.05);
  assert.ok(Math.abs(lasts((time) => time < 12.4) - 12.4) < 0.06);
});

test('holding the attack button never gives more than 1s', () => {
  const { game, boss } = stunned({ classId: 'ranged' });
  game.input.mouse.buttons.add('Mouse0');
  run(game, 13.2);
  assert.equal(boss.collapsed, false);
});

test('The Long Way fits into 9s plus the time to finish', () => {
  const setup = stunned({ classId: 'scythe', path: fullPath(getClass('scythe')), at: 100, prepare: ({ boss }) => {
    boss.stun.time = 9;
    Object.assign(boss, { hp: 1e12, maxHp: 1e12 });
  } });
  const { game, state, player, boss, stun } = setup;
  const said = [];
  const { say } = player.sign;
  player.sign.say = (text, options) => { said.push(text); say.call(player.sign, text, options); };
  let before = stun.hits;
  for (const key of 'LLEELLEEELELLEEE') {
    (key === 'L' ? click : slash)(setup);
    assert.ok(stun.hits > before, `${key} missed after ${stun.hits} hits`);
    before = stun.hits;
  }
  game.input.mouse.buttons.add('Mouse0');
  press(game, 'Mouse0');
  assert.ok(until(game, () => player.heavy.phase?.(game.clock) === 3 || !boss.collapsed, 4));
  game.input.mouse.buttons.delete('Mouse0');
  assert.ok(until(game, () => said.includes('DRAIN!'), 3), said.join(' '));
  assert.equal(boss.collapsed, true);
  assert.ok(state.map.reach(boss) < 5);
});

test('the counter counts hits and damage of this stun only, and saves the best once', () => {
  const { game, state, player, boss, stun } = stunned();
  const { arena } = game.run;
  let saved = 0;
  const { noteStun } = arena;
  arena.noteStun = (...values) => { saved++; return noteStun.apply(arena, values); };
  const strike = () => DamageSystem.deal(player, boss, { clock: game.clock, flat: 100, world: state });
  strike();
  strike();
  strike();
  assert.deepEqual([stun.hits, stun.damage], [3, 300]);
  game.render();
  assert.ok(until(game, () => !boss.collapsed, 14));
  strike();
  assert.deepEqual([stun.hits, stun.damage], [3, 300]);
  game.render();
  run(game, 1);
  assert.equal(saved, 1);
  assert.equal(arena.record('matt').stun, 300);
});

test('the boss trembles for exactly the last 2s, and the bar shows the time for Frank too', () => {
  const { game, boss, stun } = stunned({ id: 'frank' });
  assert.ok(boss.collapseLeft > 0.95 && boss.collapseLeft <= 1);
  while (boss.collapsed) {
    assert.equal(stun.trembling, stun.left <= 2);
    assert.equal(boss.trembleOffset() !== null, stun.trembling);
    run(game, 1 / 60);
  }
  assert.equal(stun.trembling, false);
});

test('the floor turns bright in a stun and dark again after it', () => {
  const { game, state, boss } = stunned();
  const floor = state.map.visuals;
  run(game, 0.6);
  assert.equal(floor.calm, 1);
  assert.ok(until(game, () => !boss.collapsed, 14));
  run(game, 0.8);
  assert.equal(floor.calm, 0);
});
