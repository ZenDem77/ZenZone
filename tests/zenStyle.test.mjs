import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { MercyWait } from '../cinematics/MercyWait.js';
import { CONFIG } from '../data/config.js';
import { RECORDINGS } from '../data/recordings.js';
import { SOUNDS } from '../data/sounds.js';
import { STYLE_ART, ZEN_STYLE } from '../data/zenStyle.js';
import { Boss } from '../entities/Boss.js';
import { StarShard } from '../entities/zen/StarShard.js';
import { Tear } from '../entities/zen/Tear.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const { slash, redSlash, lunge, redLunge, shots } = ZEN_STYLE;
const SHARES = CONFIG.damage.multipliers;
const near = (value, expected, slack = 0.02) => assert.ok(Math.abs(value - expected) < slack, `${value} instead of ${expected}`);
const until = (game, ready, seconds = 12) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) game.update();
  assert.ok(ready(), 'never happened');
};

const arena = (seed = 1) => {
  const visit = zenRoom(3, { seed });
  const { boss, player, state } = visit;
  const hits = [];
  const played = [];
  const { takeDamage } = player;
  player.takeDamage = function (amount, ...rest) {
    hits.push(amount / (DamageSystem.calculate(boss, player, 'normal') * (player.passive?.damageTaken() ?? 1)));
    takeDamage.call(this, amount, ...rest);
    this.hp = this.maxHp;
  };
  const { sound } = state;
  state.sound = (name, options) => { played.push(name); return sound.call(state, name, options); };
  return { ...visit, hits, played };
};
const cast = ({ boss, player, game, state }, id, zen = [640, 300], me = [640, 420]) => {
  boss.brain.surgeAt = Infinity;
  boss.brain.restUntil = Infinity;
  until(game, () => boss.state === 'chasing' && game.clock > boss.dormantUntil);
  boss.hazards = [];
  Object.assign(boss, { x: zen[0], y: zen[1] });
  Object.assign(player, { x: me[0], y: me[1] });
  boss.brain.refocus(player);
  boss.brain.rest = () => { boss.brain.combo = null; boss.brain.restUntil = Infinity; };
  boss.brain.combo = { intent: 'test', suits: [], moves: [id] };
  boss.brain.step = 0;
  boss.faceToward(player);
  boss.perform(id, 0, state);
};
const land = ({ boss, game }) => until(game, () => boss.state !== 'windup');
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('only Apex Zen fights in his own style, and its warnings are never shorter than the plain attacks', () => {
  for (const difficulty of [1, 2]) {
    const { moves } = new Boss(0, 0, difficulty);
    assert.deepEqual(['slash', 'redSlash', 'lunge', 'redLunge', 'shots'].map((id) => moves[id].art), Array(5).fill(undefined));
  }
  const { moves } = new Boss(0, 0, 3);
  const { windups } = CONFIG.boss;
  for (const id of ['slash', 'redSlash', 'lunge', 'redLunge', 'shots']) {
    assert.ok(moves[id].art, id);
    assert.ok((moves[id].windup ?? windups[moves[id].type]) >= windups[moves[id].type], id);
  }
});

test('World Cut leaves a tear that snaps shut later: staying close is safe, stepping back into it is not', () => {
  for (const [distance, caught] of [[110, false], [slash.tear.radius, true], [slash.tear.radius + 110, false]]) {
    const visit = arena();
    const { boss, game, player, hits } = visit;
    cast(visit, 'slash');
    land(visit);
    const [tear] = boss.hazards;
    assert.ok(tear instanceof Tear);
    hits.length = 0;
    player.guardUntil = -Infinity;
    Object.assign(player, { x: boss.x, y: boss.y + distance });
    until(game, () => tear.landed);
    assert.equal(hits.length, caught ? 1 : 0, `${distance}`);
    if (caught) near(hits[0], slash.tear.share);
    assert.ok(tear.delay >= 0.6);
  }
});

test('the red World Cut tears a straight line that a sidestep avoids', () => {
  for (const [aside, caught] of [[0, true], [redSlash.tear.width / 2 + 40, false]]) {
    const visit = arena();
    const { boss, game, player, hits } = visit;
    cast(visit, 'redSlash');
    land(visit);
    const [tear] = boss.hazards;
    hits.length = 0;
    until(game, () => !player.isStaggered(game.clock));
    Object.assign(player, { x: boss.x + aside, y: boss.y + 150, guardUntil: -Infinity, invincibleUntil: -Infinity });
    until(game, () => tear.landed);
    assert.equal(hits.length, caught ? 1 : 0);
  }
});

test('Rift Step takes Zen out of a tear beside the player, at a spot shown before the hit, and never into a wall', () => {
  for (const id of ['lunge', 'redLunge']) {
    for (const [zen, me] of [[[640, 200], [640, 560]], [[200, 200], [60, 60]], [[900, 500], [1230, 670]]]) {
      const visit = arena();
      const { boss, game, player, state, hits } = visit;
      cast(visit, id, zen, me);
      until(game, () => boss.aimLocked);
      const exit = { ...boss.skills.step.exit };
      land(visit);
      assert.ok(gap(boss, exit) < 2, 'he came out somewhere else');
      assert.ok(gap(boss, player) < ZEN_STYLE[id].gap + 60);
      assert.equal(state.map.blocksCircle({ x: boss.x, y: boss.y, radius: boss.radius - 1 }), false);
      near(hits[0], SHARES[ZEN_STYLE[id].type] * ZEN_STYLE[id].share);
    }
  }
});

test('Rift Step comes out on the side the player keeps dashing to', () => {
  for (const side of [-1, 1]) {
    const visit = arena();
    const { boss, game } = visit;
    boss.brain.dashes.lean = side;
    cast(visit, 'lunge', [640, 200], [640, 420]);
    until(game, () => boss.aimLocked);
    assert.equal(Math.sign(boss.skills.step.exit.x - 640), -side);
  }
});

test('walking away before the hit avoids Rift Step', () => {
  const visit = arena();
  const { boss, game, player, hits } = visit;
  cast(visit, 'redLunge', [640, 200], [640, 420]);
  until(game, () => boss.aimLocked);
  const { exit } = boss.skills.step;
  const away = Math.atan2(player.y - exit.y, player.x - exit.x);
  Object.assign(player, { x: exit.x + Math.cos(away) * (redLunge.radius + 40), y: exit.y + Math.sin(away) * (redLunge.radius + 40) });
  land(visit);
  assert.deepEqual(hits, []);
  assert.ok(lunge.radius <= redLunge.radius);
});

test('Broken Stars circle Zen and fly one by one in one of several rhythms, and each is a small hit', () => {
  const visit = arena();
  const { boss, game, player, state, hits } = visit;
  cast(visit, 'shots', [640, 160], [640, 600]);
  land(visit);
  const { stars } = boss.skills;
  assert.equal(stars.stars.length, shots.count);
  assert.equal(boss.isQuiet(state), false);
  const seen = new Set();
  const times = [];
  until(game, () => {
    state.projectiles.filter((shot) => shot instanceof StarShard && !seen.has(shot)).forEach((shot) => { seen.add(shot); times.push(game.clock); });
    return seen.size === shots.count;
  });
  assert.ok(times.every((time, index) => index === 0 || time > times[index - 1]));
  run(game, 1.5);
  assert.ok(hits.length > 0 && player.alive);
  hits.forEach((hit) => near(hit, shots.share));
  assert.ok(new Set(shots.rhythms.map((rhythm) => rhythm.join())).size >= 3);
  shots.rhythms.forEach((rhythm) => assert.equal(rhythm.length, shots.count));
});

test('stunning Zen shatters the stars that are still circling him', () => {
  const visit = arena();
  const { boss, game, state } = visit;
  cast(visit, 'shots', [640, 160], [640, 600]);
  land(visit);
  boss.applyStagger(game.clock, 1);
  assert.equal(boss.skills.stars.stars.length, 0);
  run(game, 0.6);
  assert.equal(state.projectiles.filter((shot) => shot instanceof StarShard).length, 0);
});

test('every new attack has its own sounds with recordings, and draws at every moment', () => {
  const expected = { slash: ['cutDraw', 'cutSwing', 'tearSnap'], lunge: ['stepDraw', 'stepOut'], shots: ['starsDraw', 'starsScatter', 'starShot'] };
  for (const [id, sounds] of Object.entries(expected)) {
    const visit = arena();
    const { game, played } = visit;
    cast(visit, id);
    played.length = 0;
    for (let i = 0; i < 150; i++) {
      game.update();
      if (i % 5 === 0) game.render();
    }
    sounds.forEach((name) => {
      assert.ok(played.includes(name), name);
      assert.ok(SOUNDS[name] && RECORDINGS[name], name);
    });
  }
});

test('Zen on Apex aims once, when the warning appears, and no attack turns after the player', () => {
  for (const id of ['slash', 'redSlash', 'gold', 'lunge', 'redLunge', 'grasp', 'chain']) {
    const visit = arena();
    const { boss, game, player } = visit;
    cast(visit, id, [640, 200], [640, 420]);
    const { angle } = boss;
    const exit = { ...boss.skills.step.exit };
    until(game, () => {
      if (boss.state !== 'windup') return true;
      Object.assign(player, { x: Math.min(1100, player.x + 12), y: 420 });
      assert.equal(boss.angle, angle, id);
      assert.deepEqual({ ...boss.skills.step.exit }, exit, id);
      return false;
    });
  }
});

test('Zen on Challenger still turns with the player while he winds up', () => {
  const { boss, player, game, state } = zenRoom(2);
  boss.brain.restUntil = Infinity;
  until(game, () => boss.state === 'chasing' && game.clock > boss.dormantUntil);
  Object.assign(boss, { x: 640, y: 200 });
  Object.assign(player, { x: 640, y: 420 });
  boss.faceToward(player);
  boss.perform('redSlash', 0, state);
  const { angle } = boss;
  player.x = 900;
  run(game, 0.2);
  assert.notEqual(boss.angle, angle);
});

test('Zen on Apex swings his body through the hit with a fierce face, then calms down', () => {
  const visit = arena();
  const { boss, game, player } = visit;
  cast(visit, 'slash');
  run(game, 0.2);
  const back = boss.animator.current(boss);
  assert.ok(back.pull > 0 && back.wobble < 0, 'he leans away first');
  land(visit);
  run(game, 0.1);
  const through = boss.animator.current(boss);
  assert.ok(through.pull < 0 && through.wobble > 0, 'he follows through');
  assert.equal(boss.expression.choose(player), boss.expression.mood.windup.normal);
  run(game, 0.5);
  assert.equal(boss.animator.current(boss), null);
  assert.notEqual(boss.expression.choose(player), boss.expression.mood.windup.normal);
});

test('the tear shows its full dangerous width and opens after the blade has passed', () => {
  const { after, slit } = STYLE_ART.tear;
  assert.equal(slit, 1);
  assert.ok(after >= 0.1 && after < slash.tear.delay - 0.5);
});

test('a dash or a pull at the start of a warning never throws his aim far past the player', () => {
  for (const speed of [900, -900]) {
    const visit = arena();
    const { boss, player } = visit;
    boss.brain.playerVelocity = () => ({ x: speed, y: speed });
    cast(visit, 'redSlash', [640, 200], [640, 420]);
    const ahead = Math.atan2(player.y - boss.y, player.x - boss.x);
    assert.ok(Math.abs(boss.angle - ahead) < 0.5, `${boss.angle - ahead}`);
  }
});

test('no slash or windup pose stays frozen on Zen when he carries the player out or waits at the end', () => {
  const lost = arena();
  cast(lost, 'slash');
  land(lost);
  assert.ok(lost.boss.time < lost.boss.slashShownUntil);
  lost.state.startDying();
  assert.ok(lost.boss.time >= lost.boss.slashShownUntil);
  assert.equal(lost.boss.animator.current(lost.boss), null);

  const waiting = arena();
  cast(waiting, 'redSlash');
  run(waiting.game, 0.3);
  assert.ok(waiting.boss.animator.current(waiting.boss));
  new MercyWait(waiting.state).start();
  assert.equal(waiting.boss.animator.current(waiting.boss), null);
});

test('no effect of his last attack stays frozen on the ground once the fight is over', () => {
  for (const id of ['lunge', 'swap', 'shots', 'chain', 'grasp']) {
    const visit = arena();
    const { boss, game, state } = visit;
    cast(visit, id, [340, 230], [900, 500]);
    land(visit);
    run(game, 0.05);
    new MercyWait(state).start();
    const drawn = [];
    const ctx = new Proxy({}, { get: (_, key) => (key === 'globalAlpha' ? 1 : (...args) => { if (['fill', 'stroke', 'fillRect'].includes(key)) drawn.push(key); return key.startsWith?.('create') ? { addColorStop() {} } : args; }), set: () => true });
    boss.renderScript(ctx);
    boss.renderSlash(ctx);
    boss.renderOver(ctx);
    assert.deepEqual(drawn, [], id);
  }
});
