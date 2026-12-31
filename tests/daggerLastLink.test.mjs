import './helpers/headless.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { VOLLEY } from '../data/dagger/volley.js';
import { DAGGER_SCENES } from '../data/dagger/scenes.js';
import { LAST_LINK_SCRIPT } from '../data/dagger/solid.js';
import { LAST_LINK_SCORES } from '../data/dagger/lastLinkScore.js';
import { STEPS, arena, clicks, foe, near, openDomain, run, wait } from './helpers/dagger.mjs';
import { last as solidLast, play, press, solid } from './helpers/dagger3d.mjs';
import { recorder } from './helpers/recorder.mjs';

const TICK = 1 / 60;
const LEVELS = [0, 1, 2, 3, 4];
const { last: LAST } = DAGGER_SCENES;

const enter = (combos, { distance = 150, prepare = () => {} } = {}) => {
  const setup = arena(STEPS.umbra, { current: 1 });
  setup.enemy = Object.assign(foe(setup, distance), { maxHp: 1e9, hp: 1e9 });
  setup.played = [];
  const real = setup.state.sound.bind(setup.state);
  setup.state.sound = (name, options) => {
    setup.played.push({ name, options, at: setup.state.ultimateScene?.time ?? null });
    return real(name, options);
  };
  openDomain(setup);
  wait(setup, 1.1);
  setup.player.current.set(1);
  setup.player.cuts.row.finished = combos;
  prepare(setup);
  setup.home = { x: setup.player.x, y: setup.player.y };
  setup.game.input.pressed.push({ code: 'KeyQ', time: setup.game.clock });
  run(setup.game, TICK);
  setup.scene = setup.state.ultimateScene;
  return setup;
};

const follow = ({ game, scene }, watch = () => {}) => {
  let frames = 0;
  for (; !scene.finished && frames < 400; frames++) {
    watch(scene, frames * TICK);
    run(game, TICK);
  }
  return frames * TICK;
};

const starts = (values) => values.filter((value, index) => value && !values[index - 1]).length;

test('more finished combos bring more shadows, and a longer scene', () => {
  const lengths = LEVELS.map((combos) => {
    const setup = enter(combos);
    assert.equal(setup.scene.circle.shades.length, VOLLEY.shadows[combos]);
    return follow(setup);
  });
  lengths.slice(1).forEach((length, index) => assert.ok(length > lengths[index] + 0.03, `${lengths}`));
  assert.ok(lengths[0] < 3 && near(lengths[4], LAST.end, 0.04), `${lengths}`);
});

test('the shadows strike one after another, each time faster', () => {
  LEVELS.forEach((combos) => {
    const setup = enter(combos);
    const seen = new Map();
    follow(setup, ({ circle }, now) => circle.shades.forEach((shade) => { if (shade.struck && !seen.has(shade)) seen.set(shade, now); }));
    const times = [...seen.values()].sort((a, b) => a - b);
    assert.equal(times.length, VOLLEY.shadows[combos]);
    assert.ok(times.at(-1) - times[0] > 0.3);
    const cues = setup.played.filter(({ name }) => name === 'lastLinkShade');
    assert.equal(cues.length, times.length);
    cues.slice(1).forEach(({ options }, index) => assert.ok(options.pitch > cues[index].options.pitch));
  });
  LAST.strikes.slice(2).forEach((at, index) => assert.ok(at - LAST.strikes[index + 1] < LAST.strikes[index + 1] - LAST.strikes[index]));
});

test('silence and a close look come before the player\'s own cut', () => {
  LEVELS.forEach((combos) => {
    const setup = enter(combos);
    const { scene, player } = setup;
    let shown = null;
    let widest = 0;
    follow(setup, () => {
      if (scene.time < LAST.strikes[0]) widest = Math.max(widest, scene.shown.zoom);
      if (!scene.landed) shown = { ...scene.shown };
    });
    assert.ok(setup.played.every(({ at }) => at === null || at <= LAST.land - 0.18 || at >= LAST.land - 1e-6), `${combos}`);
    assert.ok(shown.zoom > widest * 1.35, `${shown.zoom} ${widest}`);
    assert.ok(Math.hypot(shown.x - setup.home.x, shown.y - setup.home.y) < 60, 'the camera is with the player');
    assert.ok(player);
  });
});

test('only after four combos a second bolt falls', () => {
  LEVELS.forEach((combos) => {
    const setup = enter(combos);
    const seen = [];
    follow(setup, (scene) => seen.push(scene.bolts.some(({ trunk }) => trunk)));
    assert.equal(starts(seen), combos === 4 ? 1 : 0);
    assert.equal(setup.played.filter(({ name }) => name === 'lastLinkAgain').length, combos === 4 ? 1 : 0);
  });
});

test('the player ends on the other side with the back to the enemy, however the scene ends', () => {
  const spots = [null, 0.3, 0.8, 1.6].map((cut) => {
    const setup = enter(4);
    const { player, enemy, scene, state, home } = setup;
    if (cut === null) follow(setup, () => { if (scene.landed) assert.ok(Math.cos(scene.facing - Math.atan2(player.y - enemy.y, player.x - enemy.x)) > 0.99); });
    else {
      wait(setup, cut);
      state.endUltimate();
    }
    const side = (spot) => (spot.x - enemy.x) * (home.x - enemy.x) + (spot.y - enemy.y) * (home.y - enemy.y);
    assert.ok(side(player) < 0, 'across the enemy');
    assert.ok(Math.hypot(player.x - enemy.x, player.y - enemy.y) > enemy.radius + player.radius);
    return { x: player.x, y: player.y };
  });
  spots.slice(1).forEach((spot) => assert.ok(near(spot.x, spots[0].x, 1e-6) && near(spot.y, spots[0].y, 1e-6)));
});

test('without room behind the enemy the player stays, and nothing breaks', () => {
  const setup = enter(4, { prepare: ({ state, player }) => {
    const { x, y } = player;
    state.map.blocksEntity = (body) => Math.hypot(body.x - x, body.y - y) > 40;
  } });
  follow(setup, () => setup.state.render(recorder()));
  assert.ok(Math.hypot(setup.player.x - setup.home.x, setup.player.y - setup.home.y) < 20);
  assert.ok(setup.enemy.hp < 1e9);
});

test('the scarf and the camera come along to the new place', () => {
  const setup = enter(4);
  follow(setup);
  wait(setup, 0.05);
  const { x, y } = setup.state.cameraTarget();
  assert.ok(Math.hypot(setup.scene.shown.x - x, setup.scene.shown.y - y) < 12, `${setup.scene.shown.x - x}`);
});

test('after the hit the player and the enemy are both in the picture, also from above', () => {
  const setup = enter(4, { prepare: ({ player, enemy }) => Object.assign(player, { x: enemy.x, y: enemy.y + 170 }) });
  const { scene, player, enemy, state } = setup;
  follow(setup, () => {
    if (scene.time < LAST.again || scene.time > LAST.back) return;
    [player, enemy].forEach((one) => { const { y } = state.camera.worldToScreen(one); assert.ok(y > 70 && y < 650, `${scene.time} ${y}`); });
  });
});

test('the shadows that stood in the domain make room for the circle', () => {
  const setup = enter(4, { prepare: (one) => clicks(one, 2) });
  const { trace } = setup.player.place;
  assert.ok(trace.shades.length >= 0);
  follow(setup, ({ time }) => { if (time > LAST.stand[0] && time < LAST.shatter - 0.02) assert.ok(trace.standing === 0, `${time} ${trace.standing}`); });
  wait(setup, 1);
  assert.equal(trace.standing, 1);
});

const withoutLuck = (act) => {
  const { random } = Math;
  Math.random = () => 0.999;
  try { return act(); } finally { Math.random = random; }
};

const blows = (setup, enemy, watch = () => {}) => {
  const list = [];
  let { hp } = enemy;
  const note = () => {
    if (enemy.hp < hp) list.push({ amount: hp - enemy.hp, at: setup.scene.time });
    hp = enemy.hp;
  };
  follow(setup, (scene) => {
    note();
    watch(scene, list);
  });
  note();
  return list;
};

const crowd = (setup) => {
  setup.other = Object.assign(foe(setup, 90, 80), { maxHp: 1e9, hp: 1e9 });
  wait(setup, 0.1);
};

test('damage lands with the own cut, and as strong as the combos say', () => withoutLuck(() => {
  const [plain, ...rest] = LEVELS.map((combos) => {
    const setup = enter(combos, { prepare: crowd });
    const list = blows(setup, setup.enemy);
    assert.equal(setup.player.ultimate.last.strength, [6, 8, 10, 12, 15][combos]);
    assert.equal(list.length, combos === 4 ? 2 : 1);
    assert.ok(near(list[0].at, LAST.land, 0.04), `${list[0].at}`);
    return list.reduce((sum, { amount }) => sum + amount, 0);
  });
  rest.forEach((sum, index) => assert.ok(near(sum / plain, [8, 10, 12, 15][index] / 6, 0.01), `${sum / plain}`));
}));

test('after four combos the cut deals 70% and the second strike 30%, on everyone inside', () => withoutLuck(() => {
  ['enemy', 'other'].forEach((name) => {
    const setup = enter(4, { prepare: crowd });
    const [first, second] = blows(setup, setup[name]);
    assert.ok(near(second.at, LAST.again, 0.04));
    assert.ok(near(first.amount / (first.amount + second.amount), 0.7, 0.01), `${name} ${first.amount} ${second.amount}`);
  });
}));

test('the number of the second strike stands clear above the first', () => {
  const setup = enter(4);
  let seen = 0;
  follow(setup, ({ time }) => {
    const [first, second] = setup.state.damageNumbers.numbers.filter(({ target }) => target === setup.enemy);
    if (!second || time < LAST.again + 0.1) return;
    seen++;
    assert.ok(second.size < first.size);
    const drawn = ({ y, age, settings: { rise, lifetime } }) => y - rise * (1 - (1 - Math.min(1, age / lifetime)) ** 2);
    assert.ok(drawn(first) - drawn(second) >= (first.size + second.size) / 2, `${drawn(first)} ${drawn(second)}`);
  });
  assert.ok(seen > 5);
});

test('in 3D no number of the two strikes slides under the bars or over another, with five enemies', () => solid(({ setup, enemy }) => {
  [[90, 80], [-60, 110], [70, -120], [-110, -60]].forEach(([x, y]) => { Object.assign(foe(setup, x, y), { maxHp: 1e9, hp: 1e9 }); });
  press(setup);
  play(setup);
  wait(setup, 1.1);
  setup.player.cuts.row.finished = 4;
  setup.player.current.set(1);
  const scene = press(setup);
  let most = 0;
  play(setup, ({ view }) => {
    if (!view || !scene.landed || view.clock < LAST_LINK_SCRIPT.beats.again + 0.08 || view.clock > LAST_LINK_SCRIPT.beats.shatter) return;
    const spots = view.numbers.spread();
    most = Math.max(most, spots.length);
    spots.forEach((spot, index) => {
      assert.ok(spot.y + spot.tall / 2 <= 664, `${view.clock} ${spot.y}`);
      assert.ok(spot.x - spot.wide / 2 >= 0 && spot.x + spot.wide / 2 <= 1280, `${spot.x}`);
      spots.slice(index + 1).forEach((other) => assert.ok(Math.abs(other.x - spot.x) >= (other.wide + spot.wide) / 2 - 1 || Math.abs(other.y - spot.y) >= (other.tall + spot.tall) / 2 - 1));
    });
  });
  assert.equal(most, 10);
  assert.ok(enemy.alive);
}));

test('the domain holds until the second strike, then it closes and stuns', () => {
  const setup = enter(4);
  const { player, enemy } = setup;
  let between = 0;
  blows(setup, enemy, (scene, { length }) => {
    if (length !== 1) return;
    between++;
    assert.ok(player.domain && enemy.held && player.current.full);
  });
  assert.ok(between > 3);
  assert.equal(player.domain, null);
  assert.equal(player.current.full, false);
  assert.ok(!enemy.held);
  assert.equal(enemy.state, 'staggered');
});

test('left between the two strikes, the second still counts, and only once', () => withoutLuck(() => {
  const whole = enter(4);
  const total = blows(whole, whole.enemy).reduce((sum, { amount }) => sum + amount, 0);
  [0.3, LAST.land + 0.05, LAST.again + 0.05].forEach((moment) => {
    const setup = enter(4);
    for (let frames = 0; setup.scene.time < moment && frames < 400; frames++) run(setup.game, TICK);
    setup.state.endUltimate();
    assert.ok(near(1e9 - setup.enemy.hp, total, 2), `${moment}`);
    assert.equal(setup.player.domain, null);
  });
}));

test('the two strikes count as one ultimate, and a kill by the first breaks nothing', () => {
  const setup = enter(4);
  const { enemy } = setup;
  let counted = 0;
  const { struck } = enemy;
  enemy.struck = function count(...given) { counted++; return struck.apply(this, given); };
  blows(setup, enemy);
  assert.equal(counted, 1);
  const weak = enter(4, { prepare: ({ enemy: target }) => { target.hp = 1; } });
  follow(weak, () => weak.state.render(recorder()));
  assert.equal(weak.enemy.alive, false);
  assert.equal(weak.player.domain, null);
});

test('in 3D it is as long, as strong and as full as in 2D', () => solid(({ setup, enemy, player }) => {
  const { beats } = LAST_LINK_SCRIPT;
  const lengths = LEVELS.map((combos) => {
    Object.assign(player, { x: enemy.x - 120, y: enemy.y });
    press(setup);
    play(setup);
    wait(setup, 1.1);
    player.cuts.row.finished = combos;
    player.current.set(1);
    const scene = press(setup);
    const { play: acting } = scene.view.picture;
    assert.equal(acting.dancers.length, VOLLEY.shadows[combos]);
    const paths = [];
    const jumps = [];
    let before = 0;
    const length = play(setup, ({ view }) => {
      if (!view) return;
      if (view.clock - before > 0.1) jumps.push([before, view.clock]);
      before = view.clock;
      paths.push(acting.thunders(view.clock));
    });
    assert.equal(starts(paths), combos === 4 ? 1 : 0);
    assert.ok(jumps.length <= 1);
    jumps.forEach(([from, to]) => assert.ok(from > beats.volley[VOLLEY.shadows[combos] - 1] && to < beats.land - 0.2, `${from} ${to}`));
    wait(setup, 9);
    return length;
  });
  lengths.slice(1).forEach((length, index) => assert.ok(length > lengths[index] + 0.03, `${lengths}`));
  assert.ok(lengths[4] > 4.5 && lengths[4] <= 5.03, `${lengths}`);
}));

test('in 3D the player crosses the enemy at the hit and stands with the back to them', () => solid(({ setup }) => {
  const { land } = LAST_LINK_SCRIPT.beats;
  press(setup);
  const { picture } = solidLast(setup).view;
  const { play: acting } = picture;
  const [before, after] = [acting.hero(land - 0.01, 0), acting.hero(land + 0.3, 0)];
  assert.deepEqual(before.at, [0, 0, 0]);
  const way = [after.at[0] - acting.heart[0], after.at[2] - acting.heart[2]];
  assert.ok(way[0] * acting.heart[0] + way[1] * acting.heart[2] > 0, 'beyond the enemy');
  const ahead = [-Math.sin(after.yaw), -Math.cos(after.yaw)];
  assert.ok(ahead[0] * way[0] + ahead[1] * way[1] > 0.95 * Math.hypot(...way), 'the back to the enemy');
  play(setup);
}));

test('nobody stands in front of the face in the close look, however near the enemy is', () => {
  for (const distance of [70, 90, 120, 160, 220]) solid(({ setup, player, enemy }) => {
    press(setup);
    play(setup);
    wait(setup, 1.1);
    Object.assign(player, { x: enemy.x - distance, y: enemy.y });
    player.current.set(1);
    const scene = press(setup);
    const { picture } = scene.view;
    const { face, land } = LAST_LINK_SCRIPT.beats;
    [face + 0.02, (face + land) / 2, land - 0.02].forEach((time) => {
      const eye = picture.see(time, scene.shown);
      const spot = picture.ground.place(enemy, 0.8);
      const [foe3, own] = [eye.project(spot), eye.project([0, 1.35, 0.3])];
      const size = (enemy.radius / 26.67) * 1.3 * (own.depth / foe3.depth);
      if (foe3.depth <= 0.1 || foe3.depth > own.depth || Math.abs(foe3.x - own.x) > 420 + size * 200) return;
      assert.ok(picture.play.unveiled(eye, spot, time, 0.5) < 0.1, `${distance} ${time}`);
    });
    play(setup);
  });
});

test('the score has a strike for every shadow, and the second bolt comes on top only after four combos', () => {
  const { volley, again } = LAST_LINK_SCRIPT.beats;
  const [plain, full] = LAST_LINK_SCORES.map(({ scene }) => scene.layers);
  const near4 = (at) => (layer) => Math.abs(layer.at - at) < 0.004;
  volley.forEach((at) => assert.ok(plain.some(near4(at)), `${at}`));
  assert.ok(!plain.some(near4(again)));
  assert.ok(full.filter(near4(again)).length >= 3);
  assert.equal(full.filter((layer) => plain.includes(layer)).length, plain.length);
});

test('in 3D the score fits the combos and follows the jump', () => solid(({ setup, player }) => {
  [4, 1].forEach((combos) => {
    press(setup);
    play(setup);
    wait(setup, 1.1);
    player.cuts.row.finished = combos;
    player.current.set(1);
    const scene = press(setup);
    const plays = [];
    scene.view.sound = { playing: {}, drift: () => 0, play: (part, time) => plays.push(time), release() {}, halt() {} };
    play(setup);
    assert.equal(scene.view.score, LAST_LINK_SCORES[combos === 4 ? 1 : 0]);
    assert.equal(plays.length, combos === 4 ? 0 : 1, 'one new start of the score');
    wait(setup, 9);
  });
}));
