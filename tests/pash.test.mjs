import test from 'node:test';
import assert from 'node:assert/strict';
import { press, seedRandom } from './helpers/headless.mjs';
import { arenaFight, until } from './helpers/moonglass.mjs';
import { awake, frames, hitsOn, order, pashFight, stand } from './helpers/pash.mjs';
import { BossBrain } from '../ai/BossBrain.js';
import { DungeonBossIntro } from '../cinematics/DungeonBossIntro.js';
import { BOSS_LETTERS } from '../data/bossLetters.js';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { DUNGEON_BOSSES } from '../data/dungeonBosses.js';
import { DUNGEON_TIERS } from '../data/enemies.js';
import { PASH } from '../data/pash/fight.js';
import { PASH_VOICES } from '../data/pash/sounds.js';
import { LOOPS, SOUNDS } from '../data/sounds.js';
import { BarStun } from '../entities/arena/BarStun.js';
import { AirFist } from '../entities/pash/AirFist.js';
import { ArenaRoster } from '../systems/ArenaRoster.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { StatSystem } from '../systems/StatSystem.js';

const fists = ({ state }) => state.projectiles.filter((shot) => shot instanceof AirFist);
const thrown = (fight) => {
  until(fight.game, () => fists(fight).length > 0, 3);
  return fists(fight)[0];
};
const defendAtCue = (fight, isNear) => {
  assert.ok(until(fight.game, isNear, 6));
  press(fight.game, 'Space');
};

test('Pash is on the list at level 75 with a 9s stun bar', () => {
  const { boss } = pashFight();
  assert.equal(boss.level, 75);
  assert.equal(boss.stun.time, 9);
  assert.ok(boss.gauge instanceof BarStun);
  const { hits } = ArenaRoster.shown(false).find(({ id }) => id === 'pash');
  assert.equal(boss.maxHp, Math.round(hits * StatSystem.referenceHit(75, boss.stat('defense'))));
  assert.equal(ArenaRoster.shown(false)[0].id, 'pash');
});

test('a released game shows him first, then Yori', () => {
  assert.deepEqual(ArenaRoster.shown(true).map(({ id }) => id), ['pash', 'yori']);
});

test('his name can be written in the intro', () => {
  for (const id of [...Object.keys(DUNGEON_BOSSES), 'pash']) {
    [...DUNGEON_TIERS[id].name.toUpperCase()].filter((letter) => letter !== ' ').forEach((letter) => assert.ok(BOSS_LETTERS[letter], letter));
  }
  const { state, boss } = pashFight();
  assert.equal(new DungeonBossIntro(state, boss).letters.length, 'MASTER PASH'.length - 1);
});

test('he never walks', () => {
  const fight = pashFight();
  stand(fight, 500);
  const { x, y } = fight.boss;
  frames(fight, 5);
  assert.deepEqual([fight.boss.x, fight.boss.y], [x, y]);
});

test('every move has a windup and an attack sound that can be heard everywhere', () => {
  assert.ok(LOOPS[PASH_VOICES.presence]);
  Object.entries(PASH.moves).filter(([, { style }]) => !['surge', 'script'].includes(style)).forEach(([id]) => {
    PASH_VOICES.moves[id].forEach((name) => assert.ok(SOUNDS[name].floor >= 0.7 && SOUNDS[name].priority, name));
  });
});

test('a Long Fist crosses the room and is red', () => {
  const landed = (aside) => {
    const fight = pashFight();
    const { boss, player, state } = fight;
    const { center } = state.map;
    stand(fight, 700, Math.PI / 2, { x: center.x, y: center.y - 350 });
    const hits = [];
    const { landHit } = boss;
    boss.landHit = (world, hit) => {
      hits.push(hit.moveId);
      landHit.call(boss, world, hit);
    };
    order(fight, 'long');
    assert.equal(thrown(fight).attackType, 'red');
    player.x += aside;
    frames(fight, 1.5);
    return hits;
  };
  assert.deepEqual(landed(0), ['long']);
  assert.deepEqual(landed(120), []);
});

test('a near fist is announced before it leaves the hand', () => {
  for (const [id, distance] of [['long', 150], ['mountain', 150], ['twins', 160]]) {
    const fight = pashFight();
    stand(fight, distance);
    const heard = [];
    const { sound } = fight.state;
    fight.state.sound = (name, options) => {
      heard.push([name, fight.boss.time]);
      sound.call(fight.state, name, options);
    };
    const hits = hitsOn(fight.player);
    order(fight, id);
    until(fight.game, () => hits.length > 0, 4);
    const cues = heard.filter(([name]) => name === `${PASH.moves[id].type}Cue`);
    assert.ok(cues.length >= 1, id);
    assert.ok(fight.boss.time - cues[0][1] >= 0.45, `${id} ${fight.boss.time - cues[0][1]}`);
    if (id !== 'twins') assert.equal(cues.length, 1, id);
  }
});

test('a parried Mountain Fist flies back and fills the bar more', () => {
  const fight = pashFight();
  const { boss, player, game } = fight;
  stand(fight, 350);
  order(fight, 'mountain');
  const fist = thrown(fight);
  defendAtCue(fight, () => fist.goldHitIn(player) < 0.2);
  assert.ok(until(game, () => fist.hits === 'enemies', 1));
  const { hp } = boss;
  assert.ok(until(game, () => boss.hp < hp, 2));
  assert.equal(player.hp, player.maxHp);
  const { parry, sentBack } = boss.gauge.gains;
  assert.ok(boss.gauge.value >= parry + sentBack - 0.001, `${boss.gauge.value}`);
  assert.equal(fist.alive, false);
  assert.equal(boss.hazards.length, 0);
});

test('an evaded Mountain Fist flies on', () => {
  const fight = pashFight({ classId: 'ranged' });
  const { boss, player, game } = fight;
  stand(fight, 350);
  order(fight, 'mountain');
  const fist = thrown(fight);
  defendAtCue(fight, () => fist.goldHitIn(player) < 0.2);
  assert.ok(until(game, () => player.counters.defends === 1 && boss.gauge.value > 0, 2));
  assert.ok(boss.gauge.value >= boss.gauge.gains.parry - 1e-6 && boss.gauge.value < boss.gauge.gains.parry + boss.gauge.gains.sentBack / 2, `${boss.gauge.value}`);
  assert.deepEqual([fist.alive, fist.hits], [true, 'player']);
});

test('a Returning Fist only hits on its way back', () => {
  const fight = pashFight();
  const { boss, player, game } = fight;
  stand(fight, 320);
  const hits = hitsOn(player);
  order(fight, 'returning');
  assert.equal(boss.goldHitIn(player), Infinity);
  const fist = thrown(fight);
  until(game, () => {
    if (!fist.armed) assert.deepEqual([fist.goldHitIn(player), hits.length], [Infinity, 0]);
    return fist.armed;
  }, 3);
  const noticed = fist.goldHitIn(player);
  assert.ok(noticed >= 0.5 && noticed < 1.2, `${noticed}`);
  assert.ok(fist.y > player.y, 'it is behind the player');
  assert.ok(until(game, () => hits.length === 1, 2));
  assert.ok(fist.vy < 0, 'it comes back toward him');
});

test('a Returning Fist gives fair notice with the back to the edge', () => {
  const fight = pashFight();
  const { player, game } = fight;
  stand(fight, 600);
  order(fight, 'returning');
  const fist = thrown(fight);
  assert.ok(until(game, () => fist.armed, 3));
  assert.ok(fist.goldHitIn(player) >= 0.5);
});

test('a fist bursts at the edge, 120 px wide, and is shown first', () => {
  const fight = pashFight();
  const { boss, player, game, state } = fight;
  stand(fight, 300);
  order(fight, 'long');
  const fist = thrown(fight);
  player.x += 200;
  assert.equal(boss.hazards.length, 1);
  const [burst] = boss.hazards;
  assert.equal(burst.radius, 60);
  assert.ok(Math.abs(state.map.reach(burst) - state.map.floor) < 5);
  assert.ok(until(game, () => !fist.alive, 3));
  const gone = boss.time;
  assert.ok(until(game, () => burst.landed, 1));
  assert.ok(boss.time - gone <= 0.05);
});

test('whoever was hit by the fist or answered it is not hit by its burst', () => {
  const near = (classId, answer) => {
    const fight = pashFight({ classId });
    const { player, game } = fight;
    stand(fight, 600);
    const hits = hitsOn(player);
    order(fight, 'mountain');
    const fist = thrown(fight);
    if (answer) defendAtCue(fight, () => fist.goldHitIn(player) < 0.2);
    until(game, () => !fist.alive, 5);
    frames(fight, 0.6);
    return [hits.length, player.counters.defends];
  };
  assert.deepEqual(near('melee', false), [1, 0]);
  assert.deepEqual(near('melee', true), [0, 1]);
  assert.deepEqual(near('ranged', true), [0, 1]);
});

test('a dash through a fist at the edge counts once', () => {
  const fight = pashFight();
  const { player, game } = fight;
  stand(fight, 600);
  const hits = hitsOn(player);
  order(fight, 'long');
  const fist = thrown(fight);
  until(game, () => fist.timeToReach(player) < 0.08, 3);
  press(game, 'Mouse2');
  frames(fight, 1);
  assert.deepEqual([hits.length, player.counters.dodges.red], [0, 1]);
});

test('Close Door is only used when the player is near', () => {
  const { boss } = pashFight();
  assert.equal(boss.brain.reaching('door', 400), 'palm');
  assert.equal(boss.brain.reaching('door', 150), 'door');
  assert.equal(boss.brain.reaching('step', 500), 'mountain');
});

test('Falling Palm lands where the player stood', () => {
  const landed = (aside) => {
    const fight = pashFight();
    stand(fight, 300);
    const hits = hitsOn(fight.player);
    order(fight, 'palm');
    assert.ok(until(fight.game, () => fight.boss.hazards.length === 1, 2));
    fight.player.x += aside;
    frames(fight, 1.2);
    return hits.length;
  };
  assert.equal(landed(0), 1);
  assert.equal(landed(141), 0);
});

test('both Closing Hands arrive together and hit once', () => {
  for (const [distance, dash] of [[350, false], [350, true], [610, false]]) {
    const fight = pashFight();
    const { player, game } = fight;
    stand(fight, distance);
    const hits = hitsOn(player);
    order(fight, 'hands');
    thrown(fight);
    const pair = fists(fight);
    assert.equal(pair.length, 2);
    const [first, second] = pair.map((fist) => fist.timeToReach(player));
    assert.ok(Math.abs(first - second) < 0.05 && Math.abs(first - 0.8) < 0.05, `${first} ${second}`);
    if (dash) {
      until(game, () => pair[0].timeToReach(player) < 0.08, 2);
      press(game, 'Mouse2');
    }
    frames(fight, 1.5);
    assert.equal(hits.length, dash ? 0 : 1);
    assert.equal(player.counters.dodges.red, dash ? 1 : 0);
  }
});

test('One Step moves him once and stays on the floor', () => {
  for (const distance of [200, 300, 610]) {
    const fight = pashFight();
    const { boss, state } = fight;
    const { center, floor } = state.map;
    const from = { x: center.x, y: center.y + (distance === 610 ? 420 : 0) };
    stand(fight, distance === 610 ? 190 : distance, Math.PI / 2, from);
    const hits = hitsOn(fight.player);
    order(fight, 'step');
    frames(fight, 2, () => assert.ok(state.map.reach(boss) <= floor - boss.radius + 0.01));
    const moved = Math.hypot(boss.x - from.x, boss.y - from.y);
    assert.ok(moved > 20 && moved <= 190.01, `${moved}`);
    assert.equal(hits.length, 1, `${distance}`);
  }
});

test('he has no normal attack', () => {
  Object.entries(PASH.moves).filter(([id]) => id !== 'storm').forEach(([id, { type, lands }]) => {
    assert.ok(['red', 'gold', 'blue'].includes(type) || lands === 'red', id);
  });
});

test('the storm hits at most once every 0.6s and never staggers', () => {
  const fight = pashFight();
  const { boss, player, game } = fight;
  stand(fight, 300);
  const hits = hitsOn(player);
  const share = DamageSystem.calculate(boss, player, 'red', 0.3);
  order(fight, 'storm');
  frames(fight, 5.5, () => assert.equal(player.isStaggered(game.clock), false));
  assert.ok(hits.length >= 5 && hits.length <= 7, `${hits.length}`);
  hits.forEach(({ amount }) => assert.ok(Math.abs(amount - share) < 0.01));
  hits.slice(1).forEach(({ clock }, index) => assert.ok(clock - hits[index].clock >= 0.6 - 1e-6));
  assert.notEqual(boss.state, 'busy');
});

test('every class can walk out of the storm', () => {
  for (const { id } of CLASSES) {
    const fight = pashFight({ classId: id });
    const { boss, player, game } = fight;
    stand(fight, 350);
    const hits = hitsOn(player);
    order(fight, 'storm');
    frames(fight, 5, () => {
      const around = Math.atan2(player.y - boss.y, player.x - boss.x) + Math.PI / 2;
      const speed = player.moveSpeed(game.clock) / 60;
      player.x += Math.cos(around) * speed;
      player.y += Math.sin(around) * speed;
    });
    assert.ok(hits.length <= 1, `${id} ${hits.length}`);
  }
});

test('the storm shows its lane first', () => {
  const fight = pashFight();
  stand(fight, 250);
  const hits = hitsOn(fight.player);
  order(fight, 'storm');
  frames(fight, 0.95);
  assert.ok(fight.boss.storm && !fight.boss.storm.live);
  assert.equal(hits.length, 0);
});

test('a stun ends the storm at once', () => {
  const fight = pashFight();
  const { boss, player, state } = fight;
  stand(fight, 250);
  order(fight, 'storm');
  frames(fight, 1.5);
  const hits = hitsOn(player);
  boss.collapse(state);
  assert.equal(boss.storm, null);
  frames(fight, 9);
  assert.equal(hits.length, 0);
});

test('no combo asks for more than two dashes in a row', () => {
  const answer = (id) => {
    const { type, lands, script } = PASH.moves[id];
    return script || type === 'red' || lands === 'red' ? 'dash' : 'defend';
  };
  const swapped = ([first, ...rest]) => {
    const id = BossBrain.entry(first).move;
    const options = [id, PASH.moves[id].instead].filter(Boolean);
    return rest.length ? options.flatMap((option) => swapped(rest).map((tail) => [option, ...tail])) : options.map((option) => [option]);
  };
  const { moves, enraged } = PASH.signature;
  const lists = [...PASH.combos.map(({ moves: list, phase = 1 }) => ({ list, phase })), { list: moves, phase: 1 }, { list: enraged, phase: 2 }];
  for (const { list, phase } of lists) {
    assert.ok(list.length >= 2 && list.length <= (phase === 1 ? 3 : 4));
    list.forEach((step) => assert.ok(PASH.moves[BossBrain.entry(step).move]));
    swapped(list).forEach((path) => assert.ok(!path.some((_, index) => index > 1 && path.slice(index - 2, index + 1).every((id) => answer(id) === 'dash')), path.join()));
  }
});

test('after a combo he waits at least 1.4s', () => {
  for (let seed = 1; seed <= 5; seed++) {
    seedRandom(seed);
    const fight = pashFight();
    const { boss, player } = fight;
    stand(fight, 300);
    player.guardUntil = Infinity;
    awake(fight);
    let endedAt = null;
    let combos = 0;
    let last = null;
    frames(fight, 60, () => {
      const { combo } = boss.brain;
      if (last && !combo) endedAt = boss.time;
      last = combo;
      if (endedAt === null || !['windup', 'busy'].includes(boss.state)) return;
      assert.ok(boss.time - endedAt >= 1.4 - 1 / 30, `${boss.time - endedAt}`);
      endedAt = null;
      combos++;
    });
    assert.ok(combos >= 5, `${combos}`);
  }
});

test('two different answers never land together', () => {
  for (const distance of [150, 350, 600]) {
    for (let seed = 1; seed <= 10; seed++) {
      seedRandom(seed);
      const fight = pashFight();
      const { boss, player, state } = fight;
      stand(fight, distance);
      if (seed % 2 === 0) boss.phase = 2;
      player.guardUntil = Infinity;
      awake(fight);
      frames(fight, 60, () => {
        const spot = { x: boss.x + Math.cos(boss.angle) * distance, y: boss.y + Math.sin(boss.angle) * distance };
        if (Math.hypot(player.x - boss.x, player.y - boss.y) < boss.radius) Object.assign(player, spot);
        const dangers = boss.dangers(state);
        for (const dash of dangers.filter(({ answer }) => answer === 'dash')) {
          for (const defend of dangers.filter(({ answer }) => answer === 'defend')) {
            assert.ok(Math.abs(dash.at - defend.at) > 0.3, `${distance} ${seed} ${boss.moveId} ${dash.at} ${defend.at}`);
          }
        }
      });
    }
  }
});

test('a stun removes every fist, burst and palm', () => {
  const flying = { long: 0.9, mountain: 1.3, twins: 1.1, returning: 1.4, palm: 0.7, hands: 0.9, step: 0.5, door: 0.4 };
  for (const [id, after] of Object.entries(flying)) {
    const fight = pashFight();
    const { boss, player, state } = fight;
    stand(fight, 400);
    order(fight, id);
    frames(fight, after);
    const hits = hitsOn(player);
    boss.collapse(state);
    assert.equal(fists(fight).length, 0, id);
    assert.equal(boss.hazards.length, 0, id);
    assert.equal(boss.isQuiet(state), true, id);
    frames(fight, 9);
    assert.equal(hits.length, 0, id);
  }
});

test('a fist that was sent back still hits him in a stun, without filling the bar', () => {
  const fight = pashFight();
  const { boss, player, game, state } = fight;
  stand(fight, 500);
  order(fight, 'mountain');
  const fist = thrown(fight);
  defendAtCue(fight, () => fist.goldHitIn(player) < 0.2);
  assert.ok(until(game, () => fist.hits === 'enemies', 1));
  boss.collapse(state);
  const { hp } = boss;
  assert.ok(until(game, () => !fist.alive, 2));
  assert.ok(boss.hp < hp);
  assert.equal(boss.gauge.value, 0);
});

test('his red and gold hits stun half as long as those of others', () => {
  const { red, gold } = CONFIG.combat.hitEffects;
  const cases = { long: [330, red], door: [130, red], palm: [260, red], hands: [280, red], rising: [260, red], mountain: [330, gold], twins: [330, gold], returning: [250, gold], step: [210, gold] };
  Object.entries(cases).forEach(([id, [distance, { stagger }]]) => {
    const fight = pashFight();
    stand(fight, distance);
    const times = [];
    const { applyStagger } = fight.player;
    fight.player.applyStagger = (clock, duration, ...rest) => {
      times.push(duration);
      applyStagger.call(fight.player, clock, duration, ...rest);
    };
    order(fight, id);
    frames(fight, 4);
    assert.ok(times.length > 0, id);
    times.forEach((time) => assert.ok(Math.abs(time - stagger / 2) < 1e-9, `${id} ${time}`));
  });
});

test('his red hits deal 100% and his gold hits 150%, and other bosses keep 150% and 300%', () => {
  const taken = (state, player, type) => {
    Object.assign(player, { guardUntil: -Infinity, hp: player.maxHp });
    return DamageSystem.deal(state.foe, player, { attackType: type, clock: 1000, world: state });
  };
  const { state, player } = pashFight();
  const [normal, red, gold] = ['normal', 'red', 'gold'].map((type) => taken(state, player, type));
  assert.ok(Math.abs(gold / normal - 1.5) < 0.01, `${gold / normal}`);
  assert.ok(Math.abs(red / normal - 1) < 0.01, `${red / normal}`);
  const other = arenaFight({ id: 'matt' });
  const [plain, strong, strongest] = ['normal', 'red', 'gold'].map((type) => taken(other.state, other.player, type));
  assert.ok(Math.abs(strong / plain - 1.5) < 0.01);
  assert.ok(Math.abs(strongest / plain - 3) < 0.01);
});
