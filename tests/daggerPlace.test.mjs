import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, arena, foe, openDomain, pressQ, send, tap, wait } from './helpers/dagger.mjs';
import { recorder } from './helpers/recorder.mjs';
import { FakeAudioContext } from './helpers/fakeAudio.mjs';
import { CONFIG } from '../data/config.js';
import { DAGGER_SIGN } from '../data/dagger/signs.js';
import { DAGGER_LOOPS, DAGGER_SOUNDS } from '../data/dagger/sounds.js';
import { BoltFlash } from '../effects/dagger/BoltFlash.js';
import { DashStreak } from '../effects/dagger/DashStreak.js';
import { AudioSystem } from '../systems/AudioSystem.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchMode } from '../systems/TouchMode.js';
import { Minimap } from '../ui/Minimap.js';
import { SkillCluster } from '../ui/SkillCluster.js';

const TICK = 1 / 60;
const FLYING = 0.12;

afterEach(() => {
  TouchMode.on = false;
  ScreenFit.reset();
});

const inside = ({ far = 200, side = 0, ...options } = {}) => {
  const setup = arena(STEPS.umbra, options);
  const enemy = foe(setup, far, side);
  wait(setup, TICK);
  openDomain(setup);
  assert.ok(setup.player.domain, 'the domain is open');
  return { ...setup, enemy };
};

const listen = ({ game }) => {
  const played = [];
  game.audio.play = (name, options) => { played.push({ name, options, at: game.clock }); };
  return played;
};

const collect = ({ state }, type) => {
  const started = [];
  const add = state.effects.add.bind(state.effects);
  state.effects.add = (effect) => {
    if (effect instanceof type) started.push(effect);
    return add(effect);
  };
  return started;
};

const ordered = (owner, method, name, order) => {
  const draw = owner[method].bind(owner);
  owner[method] = (...values) => {
    order.push(name);
    return draw(...values);
  };
};

test('enemies are drawn above the dark ground and without a tint', () => {
  const setup = inside();
  const { player, state, enemy } = setup;
  wait(setup, 0.5);
  const order = [];
  ordered(player.place, 'under', 'ground', order);
  ordered(player.passive, 'renderClones', 'clones', order);
  ordered(enemy, 'render', 'enemy', order);
  ordered(player.place, 'over', 'outside', order);
  const look = enemy.tint ?? null;
  state.render(recorder());
  assert.deepEqual(order.filter((name) => name !== 'clones'), ['ground', 'enemy', 'outside']);
  assert.ok(order.indexOf('ground') < order.indexOf('clones'));
  assert.equal(enemy.tint ?? null, look);
  const { hole } = player.place;
  assert.ok(hole >= 420 - 1, `the gray starts at ${hole}`);
});

test('the ground is there only while the domain is open, and leaves quietly', () => {
  const setup = inside();
  const { player } = setup;
  wait(setup, 0.5);
  assert.ok(player.place.shown);
  const played = listen(setup);
  wait(setup, 5.8);
  assert.equal(player.domain, null);
  assert.equal(played.filter(({ name }) => name === 'domainClose').length, 1);
  assert.ok(!played.some(({ name }) => ['domainBreak', 'boltBlack'].includes(name)));
  wait(setup, 0.6);
  assert.ok(!player.place.shown);
  const ctx = recorder();
  player.place.under(ctx);
  player.place.over(ctx);
  assert.equal(ctx.seen.count, 0);
});

test('flames out of view are not drawn', () => {
  const setup = inside();
  const { player } = setup;
  wait(setup, 0.5);
  const { place } = player;
  const { x, y } = place.center;
  const all = place.border.length;
  place.view = { left: x - 2000, top: y - 2000, right: x + 2000, bottom: y + 2000 };
  assert.equal(place.seen(place.border, 1).length, all);
  place.view = { left: x, top: y - 2000, right: x + 2000, bottom: y + 2000 };
  const half = place.seen(place.border, 1);
  assert.ok(half.length > all * 0.4 && half.length < all * 0.75, `${half.length} of ${all}`);
  place.view = { left: x - 50, top: y - 50, right: x + 50, bottom: y + 50 };
  assert.equal(place.seen(place.border, 1).length, 0);
});

test('the last 1.5s can be seen and heard', () => {
  const setup = inside();
  const { player, game } = setup;
  const played = listen(setup);
  const warned = () => played.filter(({ name }) => name === 'domainWarn');
  wait(setup, player.domain.left(game.clock) - 1.6);
  assert.equal(warned().length, 0);
  assert.equal(player.place.strain, 0);
  wait(setup, 0.3);
  assert.equal(warned().length, 1);
  const first = player.place.strain;
  assert.ok(first > 0, 'the edge cracks');
  wait(setup, 0.8);
  assert.ok(player.place.strain > first, 'more and more');
  assert.equal(warned().length, 1);
});

test('Gallows takes the warning back when it makes the domain longer', () => {
  const setup = inside();
  const { player, game } = setup;
  wait(setup, player.domain.left(game.clock) - 1.4 - 0.96);
  send(setup, 'LELE');
  wait(setup, TICK);
  assert.ok(player.domain.left(game.clock) > 1.5, `${player.domain.left(game.clock)}`);
  assert.equal(player.place.strain, 0);
});

test('other sounds are far away inside and back afterwards', () => {
  const ends = {
    time: (setup) => wait(setup, 6.2),
    death: (setup) => { setup.player.hp = 0; wait(setup, 0.3); },
    leaving: ({ game }) => { game.changeState('Menu'); game.update(); },
    pausing: (setup) => { setup.state.pause(); setup.game.update(); },
  };
  for (const [name, end] of Object.entries(ends)) {
    const setup = arena(STEPS.umbra);
    const { game } = setup;
    foe(setup, 200);
    wait(setup, 0.1);
    assert.equal(game.audio.away, false, name);
    openDomain(setup);
    wait(setup, 0.1);
    assert.equal(game.audio.away, true, `${name}: inside`);
    end(setup);
    for (let left = 5; left > 0; left--) game.updateRealtime?.(TICK);
    assert.equal(game.audio.away, false, `${name}: back`);
  }
});

test('the class itself stays close while everything else is far away', () => {
  const audio = new AudioSystem({ volume: 0.6, muted: false });
  audio.connect(new FakeAudioContext());
  const used = [];
  const { channel } = audio;
  audio.channel = (recipe, pan) => {
    used.push(audio.busOf(recipe));
    return channel.call(audio, recipe, pan);
  };
  audio.stepBack(true);
  audio.play('domainCut');
  audio.play('enemySlash');
  audio.stepBack(false);
  audio.context.currentTime += 2;
  audio.play('domainCut');
  assert.deepEqual(used, ['stage', 'game', 'game']);
  assert.deepEqual(audio.context.problems, []);
  assert.ok(Object.values(DAGGER_SOUNDS).every(({ near }) => near));
  assert.ok(Object.values(DAGGER_LOOPS).every(({ near }) => near));
});

test('every dash is long, goes another way and is answered by the chains', () => {
  const setup = inside();
  const streaks = collect(setup, DashStreak);
  const played = listen(setup);
  send(setup, 'LLLL');
  assert.equal(streaks.length, 4);
  const angles = streaks.map(({ from, to }) => Math.atan2(to.y - from.y, to.x - from.x));
  assert.ok(streaks.every(({ from, to }) => Math.hypot(to.x - from.x, to.y - from.y) > 200));
  for (let index = 1; index < 4; index++) {
    const turn = Math.abs(Math.atan2(Math.sin(angles[index] - angles[index - 1]), Math.cos(angles[index] - angles[index - 1])));
    assert.ok(turn > 0.5, `dash ${index + 1} goes the same way`);
  }
  assert.equal(played.filter(({ name }) => name === 'domainCut').length, 4);
  assert.equal(played.filter(({ name }) => name === 'domainAnswer').length, 4);
  const other = inside();
  const lashes = listen(other);
  send(other, 'E');
  assert.equal(lashes.filter(({ name }) => name === 'domainLash').length, 1);
});

test('each finisher has its own picture and sound and one bolt, plain cuts have none', () => {
  const looks = {};
  for (const [id, keys] of [['thousand', 'LLLE'], ['gallows', 'LELE'], ['execution', 'EELL']]) {
    const setup = inside();
    const bolts = collect(setup, BoltFlash);
    const played = listen(setup);
    send(setup, keys.slice(0, 3));
    assert.equal(bolts.length, 0, `${id}: plain cuts`);
    const drawn = new Set();
    const { effects } = setup.state;
    const add = effects.add.bind(effects);
    effects.add = (effect) => { drawn.add(`${effect.constructor.name}${Math.round(effect.long ?? 0)}`); return add(effect); };
    send(setup, keys[3]);
    wait(setup, 0.2);
    assert.equal(bolts.length, 1, id);
    const names = played.map(({ name }) => name).filter((name) => name.startsWith('finish'));
    assert.equal(names.length, 1, names.join());
    looks[id] = { sound: names[0], drawn: [...drawn].sort().join() };
  }
  assert.equal(new Set(Object.values(looks).map(({ sound }) => sound)).size, 3);
  assert.equal(new Set(Object.values(looks).map(({ drawn }) => drawn)).size, 3);
});

test('a finished combo sounds higher the second and the third time', () => {
  const setup = inside();
  const played = listen(setup);
  send(setup, 'LLLELELEEELL');
  const rows = played.filter(({ name }) => name === 'rowDone').map(({ options }) => options.pitch);
  assert.equal(rows.length, 3);
  assert.ok(rows[1] > rows[0] && rows[2] > rows[1], rows.join());
});

const box = (player) => {
  const { sign } = player;
  const { x, y } = sign.spot(player);
  const { half } = sign;
  const { tall } = DAGGER_SIGN.place;
  return { left: x - half, right: x + half, top: y - tall, bottom: y + tall };
};
const hits = (place, { x, y, radius }, room = 0) => x + radius + room > place.left && x - radius - room < place.right && y + radius + room > place.top && y - radius - room < place.bottom;

test('the name of a finished combo never covers the target, at every edge of the screen and on both phone sizes', () => {
  const screens = [null, { long: 1280, short: 720 }, { long: 1560, short: 720, notch: 90 }];
  for (const phone of screens) {
    TouchMode.on = phone !== null;
    if (phone) {
      PhoneSizes.use();
      ScreenFit.use(phone);
    }
    for (const [far, side] of [[380, 0], [-380, 0], [0, 300], [0, -300], [300, -240], [-300, 240], [90, 0], [0, -90]]) {
      const setup = inside({ far, side });
      foe(setup, far * 0.4, side * 0.4 + 70);
      const { player, state, enemy } = setup;
      for (const key of 'LLLE') {
        player.cuts.add(key);
        wait(setup, 0.24);
      }
      wait(setup, FLYING);
      const name = `${phone?.long ?? 'computer'} at ${far}, ${side}`;
      assert.ok(player.sign.word, `${name}: the name is shown`);
      const place = box(player);
      assert.ok(!hits(place, enemy), `${name}: it covers the target`);
      const view = state.camera.visibleBounds();
      assert.ok(place.left >= view.left && place.right <= view.right && place.top >= view.top && place.bottom <= view.bottom, `${name}: ${JSON.stringify(place)} is outside ${JSON.stringify(view)}`);
    }
    ScreenFit.reset();
    PhoneSizes.reset();
  }
});

test('no button and no map of the HUD covers the name of a finished combo', () => {
  for (const phone of [null, { long: 1280, short: 720 }, { long: 1560, short: 720, notch: 90 }, { long: 915, short: 412 }]) {
    TouchMode.on = phone !== null;
    if (phone) {
      PhoneSizes.use();
      ScreenFit.use(phone);
    }
    for (const [far, side] of [[90, 0], [200, 0], [380, 0], [90, 60], [240, 160], [300, 240], [0, 300], [-90, 0], [-380, 0], [-300, -240], [0, -90]]) {
      const setup = inside({ far, side });
      const { player, state } = setup;
      for (const key of 'LLLE') {
        player.cuts.add(key);
        wait(setup, 0.24);
      }
      wait(setup, FLYING);
      const view = state.camera.visibleBounds();
      const place = box(player);
      const scale = (view.right - view.left) / CONFIG.canvas.width;
      const shown = { x: (place.left + place.right) / 2, y: (place.top + place.bottom) / 2 };
      const text = { left: (shown.x - DAGGER_SIGN.place.half * 1.2 - view.left) / scale, right: (shown.x + DAGGER_SIGN.place.half * 1.2 - view.left) / scale, top: (place.top - view.top) / scale, bottom: (place.bottom - view.top) / scale };
      for (const slot of Object.keys(CONFIG.skillCluster.icons)) assert.ok(!hits(text, SkillCluster.place(slot)), `${phone?.long ?? 'computer'} at ${far}, ${side}: the ${slot} button covers it`);
      const { centerX: x, centerY: y, radius } = new Minimap(1000);
      assert.ok(!hits(text, { x, y, radius }), `${phone?.long ?? 'computer'} at ${far}, ${side}: the map covers it`);
      assert.ok(!hits(place, setup.enemy), `${phone?.long ?? 'computer'} at ${far}, ${side}: it covers the target`);
    }
    ScreenFit.reset();
    PhoneSizes.reset();
  }
});

test('no damage number runs through the name of a finished combo', () => {
  for (const phone of [null, { long: 1280, short: 720 }, { long: 1560, short: 720, notch: 90 }]) {
    TouchMode.on = phone !== null;
    if (phone) {
      PhoneSizes.use();
      ScreenFit.use(phone);
    }
    for (const [far, side] of [[90, 0], [200, 0], [-90, 0], [0, 90], [0, -90], [90, 60], [-200, -120]]) {
      const setup = inside({ far, side });
      const { player, state, enemy } = setup;
      for (const key of 'LLLE') {
        player.cuts.add(key);
        wait(setup, 0.24);
      }
      const { damageNumbers } = state;
      let seen = 0;
      for (let step = 0; player.sign.word; step++) {
        const { x, y } = player.sign.spot(player);
        const { half, tall } = DAGGER_SIGN.place;
        for (const number of damageNumbers.numbers.filter(({ target }) => target === enemy)) {
          const eased = 1 - (1 - Math.min(1, Math.max(0, number.age) / CONFIG.damageNumbers.lifetime)) ** 2;
          const at = number.y - CONFIG.damageNumbers.rise * eased;
          const apart = Math.abs(number.x - x) > half * 1.2 + 24 || Math.abs(at - y) > tall * 0.8 + 6;
          assert.ok(step < 6 || apart, `${phone?.long ?? 'computer'} at ${far}, ${side}, step ${step}: a number at ${Math.round(number.x - x)}, ${Math.round(at - y)}`);
          seen++;
        }
        wait(setup, TICK);
      }
      assert.ok(seen > 20, `${seen}`);
    }
    ScreenFit.reset();
    PhoneSizes.reset();
  }
});

test('a perfect Backstab and Reel In are named beside the player, clear of the ring of an attack', () => {
  const setup = arena(STEPS.assassin);
  const { player, state, game } = setup;
  const enemy = foe(setup, 90);
  wait(setup, TICK);
  player.string.arm('backstab', { perfect: true, target: enemy }, game.clock);
  tap(setup);
  wait(setup, 0.35);
  tap(setup);
  wait(setup, 0.3);
  assert.equal(player.sign.word?.text, 'Backstab!');
  const other = foe(setup, 0, -150);
  other.forceAttack(state, 'gold', 'slash');
  wait(setup, 0.2);
  assert.ok(!hits(box(player), other, 20), 'the name stands in a warning');
  assert.ok(game.clock > 0);
});

test('attack and E show the marks and which one comes next, Space and dash are gray, Q is Last Link', () => {
  const setup = inside();
  const { player, game } = setup;
  const next = () => {
    const { attack, skill } = player.rowMarks;
    return `${attack.next ? 'L' : ''}${skill.next ? 'E' : ''}`;
  };
  assert.equal(next(), 'LE');
  const cluster = new SkillCluster();
  assert.equal(cluster.states(player, game.clock).ultimate.pulse, false, 'no links yet');
  for (const [key, wanted] of [['L', 'LE'], ['L', 'L'], ['L', 'E'], ['E', 'LE'], ['E', 'E'], ['E', 'L'], ['L', 'L']]) {
    send(setup, key);
    assert.equal(next(), wanted, `after ${key}: ${player.cuts.row.marks}`);
  }
  assert.deepEqual(cluster.glyph('ultimate', player), player.ultimate.settings.last.glyph);
  const states = cluster.states(player, game.clock);
  assert.ok(states.dash.gray && states.defend.gray);
  assert.ok(states.attack.mark && states.skill.mark);
  assert.equal(states.ultimate.locked, false);
  player.current.fill();
  wait(setup, 0.1);
  assert.equal(cluster.states(player, game.clock).ultimate.pulse, true);
  wait(setup, 6);
  assert.equal(player.domain, null);
  const after = cluster.states(player, game.clock);
  assert.ok(!after.dash.gray && !after.attack.mark && after.ultimate.locked);
  assert.deepEqual(cluster.glyph('ultimate', player), player.ultimateGlyph);
});

test('the row and the finisher can be read on a phone', () => {
  const { name, mark } = DAGGER_SIGN;
  assert.ok(name.size >= 20, `${name.size}`);
  assert.ok(mark.size * 2 >= 14, `${mark.size * 2}`);
  TouchMode.on = true;
  const setup = inside();
  assert.ok(setup.state.camera.zoom >= 1, `${setup.state.camera.zoom}`);
});

test('a second press of Q before a second has passed closes nothing', () => {
  const setup = inside({ current: 1 });
  pressQ(setup);
  assert.ok(setup.player.domain);
  assert.ok(setup.player.current.full, 'and spends nothing');
});
