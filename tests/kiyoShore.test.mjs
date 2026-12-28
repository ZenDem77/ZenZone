import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { lakeVisit, placeFromShore, wake } from './helpers/kiyo.mjs';
import { KIYO } from '../data/kiyo/fight.js';
import { KIYO_BODY } from '../data/kiyo/body.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { KIYO_VOICES } from '../data/kiyo/sounds.js';

const TAILS = ['flick', 'dragUnder', 'coil', 'coilSecond', 'tailSweep'];
const STEP = 1 / 60;

const visitShore = (distance, angle = Math.PI) => {
  const visit = wake(lakeVisit());
  const { state, player } = visit;
  visit.lair = state.lair;
  visit.head = state.lair.head;
  visit.heard = [];
  const { sound } = state;
  state.sound = (name, ...rest) => { visit.heard.push(name); return sound.call(state, name, ...rest); };
  state.spawner.update = () => {};
  visit.head.brain.update = () => {};
  state.camps = null;
  player.hp = player.maxHp;
  placeFromShore(visit, distance, angle);
  run(visit.game, 1.2);
  placeFromShore(visit, distance, angle);
  return visit;
};

const strike = (visit, id) => {
  const { head, state, player } = visit;
  head.script = null;
  head.state = 'chasing';
  player.guardUntil = -Infinity;
  player.invincibleUntil = -Infinity;
  player.hp = player.maxHp;
  head.perform(id, 0, state);
  head.doubled = false;
};

const each = (visit, seconds, look) => {
  for (let i = 0; i < seconds * 60; i++) {
    visit.head.brain.update = () => {};
    run(visit.game, STEP);
    look(i);
  }
};

const partsOf = ({ head }) => head.body.shown.filter(({ cue }) => cue.kind !== 'roam');
const ashore = ({ lair }, spot) => lair.ashore(spot);

test('on the shore every tail and coil comes out of the lake and never out of the ground', () => {
  for (const [distance, angle] of [[15, Math.PI], [70, 0.4], [110, 3], [148, -1.9], [148, 1.7]]) {
    const visit = visitShore(distance, angle);
    for (const id of TAILS) {
      placeFromShore(visit, distance, angle);
      strike(visit, id);
      let reached = 0;
      each(visit, 3.8, (frame) => {
        for (const { stations } of partsOf(visit)) {
          for (const spot of stations) {
            const out = ashore(visit, spot);
            if (out > 0) reached = Math.max(reached, out);
            assert.ok(out <= 1 || spot.z >= 0.95, `${id} ${distance}: sunk in the ground ${out.toFixed(0)} px ashore at ${frame} (${spot.z.toFixed(2)})`);
          }
          assert.ok(ashore(visit, stations[0]) < -60, `${id} ${distance}: starts ${ashore(visit, stations[0]).toFixed(0)} px from the shore`);
          stations.slice(1).forEach((spot, index) => assert.ok(Math.hypot(spot.x - stations[index].x, spot.y - stations[index].y) < 130, `${id} ${distance}: torn apart at ${frame}`));
        }
      });
      assert.ok(reached > 5, `${id} reaches land`);
      assert.equal(partsOf(visit).length, 0, `${id} goes back`);
    }
  }
});

test('on the shore a tail slides over the ground, it never pops up beside the player', () => {
  for (const id of ['flick', 'dragUnder', 'coil']) {
    const visit = visitShore(130);
    strike(visit, id);
    let before = 0;
    let most = 0;
    each(visit, 3.8, () => {
      const far = Math.max(0, ...partsOf(visit).flatMap(({ stations }) => stations.map((spot) => ashore(visit, spot))));
      most = Math.max(most, Math.abs(far - before));
      before = far;
    });
    assert.ok(most < 90, `${id} jumps ${most.toFixed(0)} px in one frame`);
  }
});

test('a double coil on the shore opens and snaps shut again with the same coil', () => {
  const visit = visitShore(110);
  const { head, player, game } = visit;
  player.invincibleUntil = Infinity;
  strike(visit, 'coil');
  player.invincibleUntil = Infinity;
  head.doubled = true;
  run(game, 0.9);
  const [first] = partsOf(visit);
  const radius = () => Math.min(...first.stations.map((spot) => Math.hypot(spot.x - player.x, spot.y - player.y)));
  let before = radius();
  let widest = 0;
  each(visit, 0.76, () => {
    assert.equal(partsOf(visit).length, 1);
    assert.ok(partsOf(visit)[0] === first);
    assert.ok(Math.abs(radius() - before) < 16, `jumps ${Math.abs(radius() - before)}`);
    before = radius();
    if (head.moveId === 'coilSecond') widest = Math.max(widest, before);
  });
  assert.equal(head.moveId, 'coilSecond');
  assert.ok(widest > 150, `opens to ${widest}`);
  assert.ok(before < 112, `closes to ${before}`);
});

test('a coil that catches the player on the shore holds them in a ring that still leads into the lake', () => {
  for (const id of ['coil', 'dragUnder']) {
    const visit = visitShore(120, 2.6);
    const { player } = visit;
    strike(visit, id);
    let held = 0;
    each(visit, 2.4, () => {
      if (!visit.head.grip) return;
      held++;
      const { stations } = partsOf(visit).at(-1);
      const around = new Set(stations.filter((spot) => Math.hypot(spot.x - player.x, spot.y - player.y) < 190 && spot.z > -0.5).map((spot) => Math.floor((Math.atan2(spot.y - player.y, spot.x - player.x) + Math.PI) / (Math.PI / 4))));
      assert.ok(around.size >= 7, `${id}: closed on ${around.size} of 8 sides`);
      assert.ok(ashore(visit, stations[0]) < -60);
    });
    assert.ok(held > 40, `${id} holds`);
  }
});

test('From Below never comes up through land: she bursts out of the lake and throws herself at the player', () => {
  for (const angle of [Math.PI, 0.5, -1.4]) {
    const visit = visitShore(120, angle);
    const { head, lair } = visit;
    strike(visit, 'below');
    const moves = new Set();
    let farthest = -Infinity;
    each(visit, 4, () => {
      moves.add(head.moveId);
      if (head.diving) assert.ok(lair.ashore(head) < -40, `under the ground ${lair.ashore(head).toFixed(0)}`);
      if (head.moveId === 'burst') farthest = Math.max(farthest, lair.ashore(head));
    });
    assert.ok(moves.has('burst') && !moves.has('erupt'), [...moves].join());
    assert.ok(farthest > 40, `lands ${farthest.toFixed(0)} px ashore`);
    assert.equal(head.hitsLanded, 1);
  }
});

test('her neck always leads back into the lake when she dives from the shore', () => {
  for (const angle of [Math.PI, 0.5, -1.4]) {
    const visit = visitShore(130, angle);
    const { head, lair } = visit;
    strike(visit, 'flick');
    each(visit, 3, () => {});
    strike(visit, 'strike');
    each(visit, 1, () => {});
    assert.ok(lair.ashore(head) > 0, `rests on the shore ${lair.ashore(head)}`);
    strike(visit, 'below');
    each(visit, 4, (frame) => {
      const { stations } = head.body.neck;
      const most = Math.max(0, lair.ashore(head.skull)) + 45;
      const stray = stations.filter((spot) => spot.z > -1 && lair.ashore(spot) > most);
      assert.equal(stray.length, 0, `${angle}: neck lies ${Math.max(...stray.map((spot) => lair.ashore(spot)))} px ashore at ${frame} (${head.moveId})`);
      if (head.stalking) assert.ok(Math.abs(Math.atan2(Math.sin(head.angle - Math.atan2(visit.player.y - head.y, visit.player.x - head.x)), Math.cos(head.angle - Math.atan2(visit.player.y - head.y, visit.player.x - head.x)))) < 0.2, 'faces the player');
    });
  }
});

test('in the water From Below still bursts up under the player', () => {
  for (const distance of [-200, -10]) {
    const visit = visitShore(distance);
    strike(visit, 'below');
    const moves = new Set();
    each(visit, 4, () => moves.add(visit.head.moveId));
    assert.ok(moves.has('erupt') && !moves.has('burst'), `${distance}`);
    assert.equal(visit.head.hitsLanded, 1, `${distance}`);
  }
});

test('she can be dodged while she lies in wait, but not hit', () => {
  const visit = visitShore(110);
  const { head, game } = visit;
  strike(visit, 'burst');
  run(game, 0.4);
  assert.ok(head.isInvincible(game.clock));
  assert.ok(head.lungeEnd, 'the lane shows where she goes');
  run(game, KIYO.moves.burst.windup - 0.4 - KIYO.moves.burst.travelDuration + 0.05);
  assert.ok(!head.isInvincible(game.clock));
});

test('the tail sweep reaches as far up the shore as the player stood, and no farther than her territory', () => {
  for (const [distance, reach] of [[-100, 60], [90, 126], [148, KIYO_LAKE.shore]]) {
    const visit = visitShore(distance);
    strike(visit, 'tailSweep');
    assert.ok(Math.abs(visit.head.sweepReach - reach) < 12, `${distance}: ${visit.head.sweepReach}`);
    run(visit.game, 2);
    assert.equal(visit.head.hitsLanded, 1, `${distance}`);
  }
});

test('stepping back off the shore dodges the tail sweep', () => {
  const visit = visitShore(40);
  strike(visit, 'tailSweep');
  placeFromShore(visit, 140);
  run(visit.game, 2);
  assert.equal(visit.head.hitsLanded, 0);
});

test('tails on land scrape and thud instead of splashing', () => {
  const land = visitShore(110);
  strike(land, 'flick');
  run(land.game, 1);
  assert.ok(land.heard.includes(KIYO_VOICES.land.crawl) && land.heard.includes(KIYO_VOICES.land.thud));
  const water = visitShore(-160);
  strike(water, 'flick');
  run(water.game, 1);
  assert.ok(!water.heard.includes(KIYO_VOICES.land.crawl) && !water.heard.includes(KIYO_VOICES.land.thud));
});

const leave = (visit) => {
  placeFromShore(visit, KIYO_LAKE.shore + 160);
  run(visit.game, KIYO_LAKE.away + STEP);
};

test('out of her reach she withdraws in plain sight, and is gone only once she is deep under', () => {
  for (const from of [-60, 120]) {
    const visit = visitShore(from);
    const { lair, head, state, player } = visit;
    head.hp = head.maxHp * 0.7;
    leave(visit);
    assert.equal(lair.stage, 'leaving');
    assert.ok(state.enemies.includes(head) && state.enemies.includes(head.body));
    let last = { x: head.x, y: head.y, rise: head.skull.rise, faded: head.faded };
    let shown = 0;
    let time = 0;
    while (lair.head && time < 8) {
      time += STEP;
      placeFromShore(visit, KIYO_LAKE.shore + 160);
      run(visit.game, STEP);
      if (!lair.head) break;
      assert.ok(Math.hypot(head.x - last.x, head.y - last.y) < 14, `jumps at ${time}`);
      assert.ok(Math.abs(head.skull.rise - last.rise) < 0.5);
      if (head.skull.rise > -0.75 && head.faded === 0) shown++;
      last = { x: head.x, y: head.y, rise: head.skull.rise, faded: head.faded };
    }
    assert.ok(shown > 50, `seen for ${shown} frames`);
    assert.ok(time > 2.4 && time < 5, `${time}`);
    assert.ok(last.rise < -2.5, `ends at ${last.rise}`);
    assert.ok(last.faded > 0.9, `faded ${last.faded}`);
    assert.ok(lair.ashore(last) < -120);
    assert.ok(!state.enemies.some(({ swims }) => swims));
    assert.equal(lair.stage, 'calm');
    assert.ok(player.alive);
  }
});

test('no headless neck shows while she lurks or after her head went under', () => {
  const visit = visitShore(110);
  const { head } = visit;
  const seen = () => head.body.neck.stations.some(({ z }) => z > -1);
  strike(visit, 'below');
  let lurked = 0;
  each(visit, 4, () => {
    if (!head.stalking || head.skull.rise > -1.5) return;
    lurked++;
    assert.ok(!seen(), 'lurking');
  });
  assert.ok(lurked > 20);
  leave(visit);
  while (visit.lair.head) {
    run(visit.game, STEP);
    if (head.under && head.skull.rise < -1.2) assert.ok(!seen(), 'gone under');
  }
});

test('her HP bar fades out together with her', () => {
  const visit = visitShore(110);
  const { head, state } = visit;
  leave(visit);
  const shown = () => {
    let alpha = null;
    const before = state.bossPanel.render;
    state.bossPanel.render = (ctx) => { alpha = ctx.globalAlpha; };
    state.renderBossPanel({ globalAlpha: 1, save() {}, restore() {} });
    state.bossPanel.render = before;
    return alpha;
  };
  assert.equal(shown(), 1);
  while (head.faded < 0.5) run(visit.game, STEP);
  assert.ok(shown() < 0.6);
});

test('while she withdraws she cannot attack or be hurt, and lets go of what she holds', () => {
  const visit = visitShore(100);
  const { head, lair, game } = visit;
  strike(visit, 'coil');
  leave(visit);
  assert.equal(lair.stage, 'leaving');
  assert.equal(head.grip, null);
  assert.ok(head.intangible && head.isInvincible(game.clock));
  each({ ...visit, head }, 1.5, () => assert.notEqual(head.state, 'windup'));
});

test('coming back before she is under brings her back, with the HP she had', () => {
  const visit = visitShore(100);
  const { head, lair, game } = visit;
  head.hp = head.maxHp * 0.7;
  leave(visit);
  run(game, 0.6);
  placeFromShore(visit, -80);
  run(game, 0.2);
  assert.equal(lair.stage, 'awake');
  assert.ok(lair.head === head);
  assert.ok(Math.abs(head.hp / head.maxHp - 0.7) < 0.01);
  assert.ok(!head.intangible);
});

test('once she is under, coming back means waking her again, fully healed', () => {
  const visit = visitShore(100);
  const { head, lair, game } = visit;
  head.hp = head.maxHp * 0.7;
  leave(visit);
  while (lair.head && !head.under) run(game, STEP);
  placeFromShore(visit, -120);
  for (let i = 0; i < 300 && lair.head === head; i++) run(game, STEP);
  assert.ok(lair.head !== head);
  run(game, KIYO_LAKE.wake.attack + 0.2);
  assert.equal(lair.stage, 'awake');
  assert.equal(lair.head.hp, lair.head.maxHp);
});

test('a stunned Kiyo on the shore wakes first and then withdraws', () => {
  const visit = visitShore(100);
  const { head, lair, game, state } = visit;
  head.collapse(state);
  run(game, 0.8);
  leave(visit);
  assert.equal(lair.stage, 'awake');
  for (let i = 0; i < 60 * 5 && lair.stage !== 'leaving'; i++) { placeFromShore(visit, KIYO_LAKE.shore + 160); run(game, STEP); }
  assert.equal(lair.stage, 'leaving');
  assert.ok(!head.collapsed);
});

test('the shore settings keep every root under water', () => {
  const { deep, slope, flat } = KIYO_BODY.shore;
  assert.ok(deep >= slope + flat);
});
